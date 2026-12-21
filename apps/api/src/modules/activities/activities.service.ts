import { prisma } from '../../db.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { HttpError } from '../../lib/http-error.js';
import { ensureContact, ensureDeal, ensureUser } from '../../lib/ownership.js';
import { skipTake } from '../../lib/pagination.js';
import type {
  CreateActivityBody,
  ListActivitiesQuery,
  UpdateActivityBody,
} from './activities.schema.js';

const withAuthor = { author: { select: { id: true, name: true } } } as const;

// Newest first: a timeline
export async function listActivities(
  orgId: string,
  query: ListActivitiesQuery,
) {
  const where: Prisma.ActivityWhereInput = {
    organizationId: orgId,
    ...(query.contactId && { contactId: query.contactId }),
    ...(query.dealId && { dealId: query.dealId }),
    ...(query.type && { type: query.type }),
  };
  const [data, total] = await prisma.$transaction([
    prisma.activity.findMany({
      where,
      orderBy: { occurredAt: 'desc' },
      include: withAuthor,
      ...skipTake(query),
    }),
    prisma.activity.count({ where }),
  ]);
  return { data, page: query.page, pageSize: query.pageSize, total };
}

async function findActivity(orgId: string, id: string) {
  const activity = await prisma.activity.findFirst({
    where: { id, organizationId: orgId },
    include: withAuthor,
  });
  if (!activity) throw new HttpError(404, 'NOT_FOUND', 'Activity not found');
  return activity;
}

export const getActivity = findActivity;

export async function createActivity(
  orgId: string,
  authorId: string,
  body: CreateActivityBody,
) {
  // Until Phase 3 adds logins, the author comes from the x-user-id header
  // if (!authorId)
  //   throw new HttpError(
  //     401,
  //     'NO_USER',
  //     'Send the acting user in the x-user-id header',
  //   );
  await ensureUser(orgId, authorId);
  if (body.contactId) await ensureContact(orgId, body.contactId);
  if (body.dealId) await ensureDeal(orgId, body.dealId);
  return prisma.activity.create({
    data: {
      ...body,
      occurredAt: body.occurredAt ? new Date(body.occurredAt) : undefined,
      authorId,
      organizationId: orgId,
    },
    include: withAuthor,
  });
}

export async function updateActivity(
  orgId: string,
  id: string,
  body: UpdateActivityBody,
) {
  await findActivity(orgId, id);
  return prisma.activity.update({
    where: { id },
    data: {
      ...body,
      occurredAt: body.occurredAt ? new Date(body.occurredAt) : undefined,
    },
    include: withAuthor,
  });
}

export async function deleteActivity(orgId: string, id: string) {
  await findActivity(orgId, id);
  await prisma.activity.delete({ where: { id } });
}
