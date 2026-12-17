import { z } from 'zod';
import { paging } from '../../lib/pagination.js';

export const DealStage = z.enum([
  'lead',
  'qualified',
  'proposal',
  'won',
  'lost',
]);

export const ListDealsQuery = z.object({
  q: z.string().trim().min(1).optional(),
  stage: DealStage.optional(),
  ownerId: z.uuid().optional(),
  companyId: z.uuid().optional(),
  contactId: z.uuid().optional(),
  sort: z
    .enum(['createdAt', 'expectedClose', 'valuePaise', 'title'])
    .default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
  ...paging,
});
export type ListDealsQuery = z.infer<typeof ListDealsQuery>;

export const DealIdParams = z.object({ id: z.uuid() });

export const CreateDealBody = z.object({
  title: z.string().trim().min(1).max(200),
  // Rupees in paise, a whole number: ₹2,50,000 is 25000000. Capped at ₹1,000 crore.
  valuePaise: z.number().int().min(0).max(1_000_00_00_000_00),
  stage: DealStage.default('lead'),
  expectedClose: z.iso.date().nullable().optional(), // 'YYYY-MM-DD'
  companyId: z.uuid().nullable().optional(),
  contactId: z.uuid().nullable().optional(),
  ownerId: z.uuid().nullable().optional(),
});
export type CreateDealBody = z.infer<typeof CreateDealBody>;

export const UpdateDealBody = CreateDealBody.partial();
export type UpdateDealBody = z.infer<typeof UpdateDealBody>;

export const MoveStageBody = z.object({ stage: DealStage });
