import { z } from 'zod';
import { paging } from '../../lib/pagination.js';

export const ActivityType = z.enum(['note', 'call', 'email', 'meeting']);

// Used by /contacts/:id/activities and /deals/:id/activities
export const ActivityListPaging = z.object({ ...paging });

export const ListActivitiesQuery = z.object({
  contactId: z.uuid().optional(),
  dealId: z.uuid().optional(),
  type: ActivityType.optional(),
  ...paging,
});
export type ListActivitiesQuery = z.infer<typeof ListActivitiesQuery>;

export const ActivityIdParams = z.object({ id: z.uuid() });

export const CreateActivityBody = z
  .object({
    type: ActivityType,
    body: z.string().trim().min(1).max(5000),
    occurredAt: z.iso.datetime({ offset: true }).optional(), // e.g. 2026-12-17T15:30:00+05:30
    contactId: z.uuid().optional(),
    dealId: z.uuid().optional(),
  })
  .refine((a) => a.contactId || a.dealId, {
    message: 'Link the activity to a contact, a deal, or both',
    path: ['contactId'],
  });
export type CreateActivityBody = z.infer<typeof CreateActivityBody>;

export const UpdateActivityBody = z.object({
  type: ActivityType.optional(),
  body: z.string().trim().min(1).max(5000).optional(),
  occurredAt: z.iso.datetime({ offset: true }).optional(),
});
export type UpdateActivityBody = z.infer<typeof UpdateActivityBody>;
