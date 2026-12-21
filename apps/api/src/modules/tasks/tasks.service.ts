import { prisma } from '../../db.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { istTodayRange } from '../../lib/dates.js';
import { HttpError } from '../../lib/http-error.js';
import { ensureContact, ensureDeal, ensureUser } from '../../lib/ownership.js';
import { skipTake } from '../../lib/pagination.js';
import type {
  CreateTaskBody,
  ListTasksQuery,
  UpdateTaskBody,
} from './tasks.schema.js';

const withLinks = {
  assignee: { select: { id: true, name: true } },
  contact: { select: { id: true, firstName: true, lastName: true } },
  deal: { select: { id: true, title: true } },
} as const;

const toDate = (iso: string | null | undefined) =>
  iso === undefined ? undefined : iso === null ? null : new Date(iso);

function statusFilter(status: ListTasksQuery['status']): Prisma.TaskWhereInput {
  const now = new Date();
  switch (status) {
    case 'open':
      return { doneAt: null };
    case 'overdue':
      return { doneAt: null, dueAt: { lt: now } };
    case 'today': {
      const { start, end } = istTodayRange(now);
      return { doneAt: null, dueAt: { gte: start, lt: end } };
    }
    case 'done':
      return { doneAt: { not: null } };
    case 'all':
      return {};
  }
}

export async function listTasks(orgId: string, query: ListTasksQuery) {
  const where: Prisma.TaskWhereInput = {
    organizationId: orgId,
    ...statusFilter(query.status),
    ...(query.assigneeId && { assigneeId: query.assigneeId }),
    ...(query.contactId && { contactId: query.contactId }),
    ...(query.dealId && { dealId: query.dealId }),
  };
  const [data, total] = await prisma.$transaction([
    prisma.task.findMany({
      where,
      orderBy: { dueAt: { sort: 'asc', nulls: 'last' } }, // soonest first, undated last
      include: withLinks,
      ...skipTake(query),
    }),
    prisma.task.count({ where }),
  ]);
  return { data, page: query.page, pageSize: query.pageSize, total };
}

export async function getTask(orgId: string, id: string) {
  const task = await prisma.task.findFirst({
    where: { id, organizationId: orgId },
    include: withLinks,
  });
  if (!task) throw new HttpError(404, 'NOT_FOUND', 'Task not found');
  return task;
}

async function checkLinks(orgId: string, body: UpdateTaskBody) {
  if (body.assigneeId) await ensureUser(orgId, body.assigneeId);
  if (body.contactId) await ensureContact(orgId, body.contactId);
  if (body.dealId) await ensureDeal(orgId, body.dealId);
}

export async function createTask(orgId: string, body: CreateTaskBody) {
  await checkLinks(orgId, body);
  return prisma.task.create({
    data: { ...body, dueAt: toDate(body.dueAt), organizationId: orgId },
    include: withLinks,
  });
}

export async function updateTask(
  orgId: string,
  id: string,
  body: UpdateTaskBody,
) {
  await getTask(orgId, id);
  await checkLinks(orgId, body);
  return prisma.task.update({
    where: { id },
    data: { ...body, dueAt: toDate(body.dueAt) },
    include: withLinks,
  });
}

// Idempotent: completing a done task (or reopening an open one) changes nothing,
// so a double-click or a retry keeps the original completion time
export async function setTaskDone(orgId: string, id: string, done: boolean) {
  await getTask(orgId, id);
  await prisma.task.updateMany({
    where: { id, organizationId: orgId, doneAt: done ? null : { not: null } },
    data: { doneAt: done ? new Date() : null },
  });
  return getTask(orgId, id);
}

export async function deleteTask(orgId: string, id: string) {
  await getTask(orgId, id);
  await prisma.task.delete({ where: { id } });
}
