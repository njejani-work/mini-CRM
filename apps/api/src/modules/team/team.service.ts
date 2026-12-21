import type { UserRole } from '../../generated/prisma/client.js';
import { prisma } from '../../db.js';
import { writeAudit } from '../../lib/audit.js';
import { HttpError } from '../../lib/http-error.js';
import { endAllSessions } from '../../lib/sessions.js';
import type { ChangeRoleBody } from './team.schema.js';

const publicMember = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
} as const;

export function listMembers(orgId: string) {
  return prisma.user.findMany({
    where: { organizationId: orgId, deactivatedAt: null },
    orderBy: { name: 'asc' },
    select: publicMember,
  });
}

async function findMember(orgId: string, id: string) {
  const member = await prisma.user.findFirst({
    where: { id, organizationId: orgId, deactivatedAt: null },
    select: publicMember,
  });
  if (!member) throw new HttpError(404, 'NOT_FOUND', 'Member not found');
  return member;
}

// Owner only (enforced by the router)
export async function changeRole(
  orgId: string,
  actorId: string,
  id: string,
  body: ChangeRoleBody,
) {
  if (id === actorId) {
    throw new HttpError(
      400,
      'CANNOT_CHANGE_SELF',
      'You cannot change your own role',
    );
  }
  const member = await findMember(orgId, id);
  if (member.role === 'owner') {
    throw new HttpError(
      403,
      'FORBIDDEN',
      'The owner role cannot be changed here',
    );
  }
  return prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id },
      data: { role: body.role },
      select: publicMember,
    });
    await writeAudit(tx, {
      orgId,
      actorId,
      action: 'update',
      entity: 'user',
      entityId: id,
      changes: { role: { from: member.role, to: body.role } },
    });
    return updated;
  });
}

// Owner or admin. Admins may remove members only; nobody removes the owner or themselves.
export async function removeMember(
  orgId: string,
  actorId: string,
  actorRole: UserRole,
  id: string,
) {
  if (id === actorId) {
    throw new HttpError(
      400,
      'CANNOT_REMOVE_SELF',
      'You cannot remove yourself',
    );
  }
  const member = await findMember(orgId, id);
  if (
    member.role === 'owner' ||
    (actorRole === 'admin' && member.role !== 'member')
  ) {
    throw new HttpError(
      403,
      'FORBIDDEN',
      'You do not have permission to remove this person',
    );
  }
  // Deactivate instead of delete: their activities and audit entries keep their name
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id },
      data: { deactivatedAt: new Date() },
    });
    await writeAudit(tx, {
      orgId,
      actorId,
      action: 'delete',
      entity: 'user',
      entityId: id,
    });
  });
  await endAllSessions(id); // signed out everywhere, immediately
}
