import type { Prisma } from '../generated/prisma/client.js';

export type AuditEntity =
  'company' | 'contact' | 'deal' | 'user' | 'invitation';

export interface AuditEntry {
  orgId: string;
  actorId: string;
  action: 'create' | 'update' | 'delete';
  entity: AuditEntity;
  entityId: string;
  changes?: Prisma.InputJsonValue;
}

// Takes the transaction client, so the change and its audit entry are saved together or not at all
export function writeAudit(tx: Prisma.TransactionClient, entry: AuditEntry) {
  return tx.auditLog.create({
    data: {
      organizationId: entry.orgId,
      actorId: entry.actorId,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId,
      changes: entry.changes,
    },
  });
}
