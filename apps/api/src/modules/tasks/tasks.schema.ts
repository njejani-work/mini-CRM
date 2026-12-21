import { z } from 'zod';
import { paging } from '../../lib/pagination.js';

export const ListTasksQuery = z.object({
  // open = not done · overdue = not done and past due · today = not done and due today (India time) · done · all
  status: z.enum(['open', 'overdue', 'today', 'done', 'all']).default('open'),
  assigneeId: z.uuid().optional(),
  contactId: z.uuid().optional(),
  dealId: z.uuid().optional(),
  ...paging,
});
export type ListTasksQuery = z.infer<typeof ListTasksQuery>;

export const TaskIdParams = z.object({ id: z.uuid() });

export const CreateTaskBody = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(5000).optional(),
  dueAt: z.iso.datetime({ offset: true }).nullable().optional(),
  assigneeId: z.uuid().nullable().optional(),
  contactId: z.uuid().nullable().optional(),
  dealId: z.uuid().nullable().optional(),
});
export type CreateTaskBody = z.infer<typeof CreateTaskBody>;

export const UpdateTaskBody = CreateTaskBody.partial();
export type UpdateTaskBody = z.infer<typeof UpdateTaskBody>;
