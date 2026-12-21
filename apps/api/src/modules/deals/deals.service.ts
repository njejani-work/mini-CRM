import { prisma } from '../../db.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { writeAudit } from '../../lib/audit.js';
import { HttpError } from '../../lib/http-error.js';
import {
  ensureCompany,
  ensureContact,
  ensureUser,
} from '../../lib/ownership.js';
import { skipTake } from '../../lib/pagination.js';
import type {
  CreateDealBody,
  ListDealsQuery,
  UpdateDealBody,
} from './deals.schema.js';

const withLinks = {
  company: { select: { id: true, name: true } },
  contact: { select: { id: true, firstName: true, lastName: true } },
  owner: { select: { id: true, name: true } },
} as const;

// JSON cannot carry a BigInt, so send paise as a normal number.
// A JavaScript number is exact up to about ₹90 lakh crore in paise.
type DealRow = Prisma.DealGetPayload<{ include: typeof withLinks }>;
const toJson = (deal: DealRow) => ({
  ...deal,
  valuePaise: Number(deal.valuePaise),
});

// 'YYYY-MM-DD' → a Date at midnight UTC, which the date column stores as that day
const toDate = (day: string | null | undefined) =>
  day === undefined
    ? undefined
    : day === null
      ? null
      : new Date(`${day}T00:00:00Z`);

export async function listDeals(orgId: string, query: ListDealsQuery) {
  const where: Prisma.DealWhereInput = {
    organizationId: orgId,
    ...(query.stage && { stage: query.stage }),
    ...(query.ownerId && { ownerId: query.ownerId }),
    ...(query.companyId && { companyId: query.companyId }),
    ...(query.contactId && { contactId: query.contactId }),
    ...(query.q && { title: { contains: query.q, mode: 'insensitive' } }),
  };
  const [rows, total] = await prisma.$transaction([
    prisma.deal.findMany({
      where,
      orderBy: { [query.sort]: query.order },
      include: withLinks,
      ...skipTake(query),
    }),
    prisma.deal.count({ where }),
  ]);
  return {
    data: rows.map(toJson),
    page: query.page,
    pageSize: query.pageSize,
    total,
  };
}

async function findDeal(orgId: string, id: string) {
  const deal = await prisma.deal.findFirst({
    where: { id, organizationId: orgId },
    include: withLinks,
  });
  if (!deal) throw new HttpError(404, 'NOT_FOUND', 'Deal not found');
  return deal;
}

export async function getDeal(orgId: string, id: string) {
  return toJson(await findDeal(orgId, id));
}

async function checkLinks(orgId: string, body: UpdateDealBody) {
  if (body.companyId) await ensureCompany(orgId, body.companyId);
  if (body.contactId) await ensureContact(orgId, body.contactId);
  if (body.ownerId) await ensureUser(orgId, body.ownerId);
}

export async function createDeal(
  orgId: string,
  actorId: string,
  body: CreateDealBody,
) {
  await checkLinks(orgId, body);
  const deal = await prisma.$transaction(async (tx) => {
    const created = await tx.deal.create({
      data: {
        ...body,
        expectedClose: toDate(body.expectedClose),
        organizationId: orgId,
      },
      include: withLinks,
    });
    await writeAudit(tx, {
      orgId,
      actorId,
      action: 'create',
      entity: 'deal',
      entityId: created.id,
      changes: body,
    });
    return created;
  });
  return toJson(deal);
}

export async function updateDeal(
  orgId: string,
  actorId: string,
  id: string,
  body: UpdateDealBody,
) {
  const before = await findDeal(orgId, id);
  await checkLinks(orgId, body);
  const deal = await prisma.$transaction(async (tx) => {
    const updated = await tx.deal.update({
      where: { id },
      data: { ...body, expectedClose: toDate(body.expectedClose) },
      include: withLinks,
    });
    // A stage change records where it moved from, so the history reads "lead → won"
    const changes =
      body.stage && body.stage !== before.stage
        ? { ...body, stage: { from: before.stage, to: body.stage } }
        : body;
    await writeAudit(tx, {
      orgId,
      actorId,
      action: 'update',
      entity: 'deal',
      entityId: id,
      changes,
    });
    return updated;
  });
  return toJson(deal);
}

export async function deleteDeal(orgId: string, actorId: string, id: string) {
  await findDeal(orgId, id);
  await prisma.$transaction(async (tx) => {
    await tx.deal.delete({ where: { id } });
    await writeAudit(tx, {
      orgId,
      actorId,
      action: 'delete',
      entity: 'deal',
      entityId: id,
    });
  });
}
