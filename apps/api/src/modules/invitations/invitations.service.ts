import type { UserRole } from '../../generated/prisma/client.js';
import { config } from '../../config.js';
import { prisma } from '../../db.js';
import { writeAudit } from '../../lib/audit.js';
import { emailSender } from '../../lib/email.js';
import { HttpError } from '../../lib/http-error.js';
import { hashToken, newToken } from '../../lib/tokens.js';
import type { CreateInvitationBody } from './invitations.schema.js';

const INVITE_DAYS = 7;

// Never return tokenHash to the client
const publicInvitation = {
  id: true,
  email: true,
  role: true,
  expiresAt: true,
  createdAt: true,
  invitedBy: { select: { id: true, name: true } },
} as const;

export async function createInvitation(
  orgId: string,
  actorId: string,
  actorRole: UserRole,
  body: CreateInvitationBody,
) {
  if (body.role === 'admin' && actorRole !== 'owner') {
    throw new HttpError(403, 'FORBIDDEN', 'Only the owner can invite admins');
  }
  // One account per email across the whole app (users.email is unique)
  const existing = await prisma.user.findUnique({
    where: { email: body.email },
  });
  if (existing) {
    throw new HttpError(
      409,
      'CONFLICT',
      'This email already has a Mini CRM account',
    );
  }

  const token = newToken();
  const invitation = await prisma.$transaction(async (tx) => {
    // A new invite to the same person replaces any older pending one
    await tx.invitation.deleteMany({
      where: { organizationId: orgId, email: body.email, acceptedAt: null },
    });
    const created = await tx.invitation.create({
      data: {
        organizationId: orgId,
        email: body.email,
        role: body.role,
        tokenHash: hashToken(token),
        invitedById: actorId,
        expiresAt: new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000),
      },
      select: { ...publicInvitation, organization: { select: { name: true } } },
    });
    await writeAudit(tx, {
      orgId,
      actorId,
      action: 'create',
      entity: 'invitation',
      entityId: created.id,
      changes: { email: body.email, role: body.role },
    });
    return created;
  });

  // Sent after the transaction commits: an email must never point at a row that was rolled back
  await emailSender.send(
    body.email,
    `You're invited to ${invitation.organization.name} on Mini CRM`,
    `Open this link within ${INVITE_DAYS} days to join:\n` +
      `${config.WEB_ORIGIN}/accept-invite?token=${token}`,
  );
  const { organization: _organization, ...result } = invitation;
  return result;
}

export function listPendingInvitations(orgId: string) {
  return prisma.invitation.findMany({
    where: {
      organizationId: orgId,
      acceptedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
    select: publicInvitation,
  });
}

export async function revokeInvitation(
  orgId: string,
  actorId: string,
  id: string,
) {
  await prisma.$transaction(async (tx) => {
    const removed = await tx.invitation.deleteMany({
      where: { id, organizationId: orgId, acceptedAt: null },
    });
    if (removed.count === 0)
      throw new HttpError(404, 'NOT_FOUND', 'Invitation not found');
    await writeAudit(tx, {
      orgId,
      actorId,
      action: 'delete',
      entity: 'invitation',
      entityId: id,
    });
  });
}
