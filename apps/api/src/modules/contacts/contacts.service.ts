import { prisma } from '../../db.js';
import { writeAudit } from '../../lib/audit.js';
import { HttpError } from '../../lib/http-error.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type {
  CreateContactBody,
  ListContactsQuery,
  UpdateContactBody,
} from './contacts.schema.js';

export async function listContacts(orgId: string, query: ListContactsQuery) {
  const where: Prisma.ContactWhereInput = {
    organizationId: orgId,
    ...(query.companyId && { companyId: query.companyId }),
    ...(query.q && {
      OR: [
        { firstName: { contains: query.q, mode: 'insensitive' } },
        { lastName: { contains: query.q, mode: 'insensitive' } },
        { email: { contains: query.q, mode: 'insensitive' } },
      ],
    }),
  };

  const [data, total] = await prisma.$transaction([
    prisma.contact.findMany({
      where,
      orderBy: { [query.sort]: 'asc' },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: { company: { select: { id: true, name: true } } },
    }),
    prisma.contact.count({ where }),
  ]);
  return { data, page: query.page, pageSize: query.pageSize, total };
}

export async function getContact(orgId: string, id: string) {
  const contact = await prisma.contact.findFirst({
    where: { id, organizationId: orgId },
    include: { company: { select: { id: true, name: true } } },
  });
  if (!contact) {
    throw new HttpError(404, 'NOT_FOUND', 'Contact not found');
  }
  return contact;
}

// IDs sent by the client must point inside the caller's workspace
async function checkLinks(orgId: string, body: UpdateContactBody) {
  if (body.companyId) {
    const company = await prisma.company.findFirst({
      where: { id: body.companyId, organizationId: orgId },
    });
    if (!company) throw new HttpError(404, 'NOT_FOUND', 'Company not found');
  }
  if (body.ownerId) {
    const owner = await prisma.user.findFirst({
      where: { id: body.ownerId, organizationId: orgId },
    });
    if (!owner) throw new HttpError(404, 'NOT_FOUND', 'Owner not found');
  }
}

export async function createContact(
  orgId: string,
  actorId: string,
  body: CreateContactBody,
) {
  await checkLinks(orgId, body);
  return prisma.$transaction(async (tx) => {
    const contact = await tx.contact.create({
      data: { ...body, organizationId: orgId },
    });
    await writeAudit(tx, {
      orgId,
      actorId,
      action: 'create',
      entity: 'contact',
      entityId: contact.id,
      changes: body,
    });
    return contact;
  });
}

export async function updateContact(
  orgId: string,
  actorId: string,
  id: string,
  body: UpdateContactBody,
) {
  await getContact(orgId, id);
  await checkLinks(orgId, body);
  return prisma.$transaction(async (tx) => {
    const contact = await tx.contact.update({ where: { id }, data: body });
    await writeAudit(tx, {
      orgId,
      actorId,
      action: 'update',
      entity: 'contact',
      entityId: id,
      changes: body,
    });
    return contact;
  });
}

export async function deleteContact(
  orgId: string,
  actorId: string,
  id: string,
) {
  await getContact(orgId, id);
  await prisma.$transaction(async (tx) => {
    await tx.contact.delete({ where: { id } });
    await writeAudit(tx, {
      orgId,
      actorId,
      action: 'delete',
      entity: 'contact',
      entityId: id,
    });
  });
}
