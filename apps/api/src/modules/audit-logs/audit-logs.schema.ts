import { z } from 'zod';
import { paging } from '../../lib/pagination.js';

export const ListAuditLogsQuery = z.object({
  entity: z
    .enum([
      'company',
      'contact',
      'deal',
      'activity',
      'task',
      'user',
      'invitation',
    ])
    .optional(),
  entityId: z.uuid().optional(),
  actorId: z.uuid().optional(),
  ...paging,
});
export type ListAuditLogsQuery = z.infer<typeof ListAuditLogsQuery>;
