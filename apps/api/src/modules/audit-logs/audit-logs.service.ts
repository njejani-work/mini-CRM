import { prisma } from '../../db.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { skipTake } from '../../lib/pagination.js';
import type { ListAuditLogsQuery } from './audit-logs.schema.js';

// Entries are written by the services (lib/audit.ts); reading is limited to owners and admins
export async function listAuditLogs(orgId: string, query: ListAuditLogsQuery) {
  const where: Prisma.AuditLogWhereInput = {
    organizationId: orgId,
    ...(query.entity && { entity: query.entity }),
    ...(query.entityId && { entityId: query.entityId }),
    ...(query.actorId && { actorId: query.actorId }),
  };
  const [data, total] = await prisma.$transaction([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { actor: { select: { id: true, name: true } } },
      ...skipTake(query),
    }),
    prisma.auditLog.count({ where }),
  ]);
  return { data, page: query.page, pageSize: query.pageSize, total };
}
