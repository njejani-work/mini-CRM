import { prisma } from '../../db.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { skipTake } from '../../lib/pagination.js';
import type { ListAuditLogsQuery } from './audit-logs.schema.js';

// Read-only for now. Phase 3 adds writing entries automatically and limits reading to admins.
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
