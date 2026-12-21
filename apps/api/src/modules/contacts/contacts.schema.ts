import { z } from 'zod';

export const ListContactsQuery = z.object({
  q: z.string().trim().min(1).optional(),
  companyId: z.uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.enum(['lastName', 'firstName', 'createdAt']).default('lastName'),
});
export type ListContactsQuery = z.infer<typeof ListContactsQuery>;

export const ContactIdParams = z.object({ id: z.uuid() });

const PHONE = /^\+[1-9][0-9]{7,14}$/;

export const CreateContactBody = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().max(100).optional(),
  email: z.string().trim().toLowerCase().pipe(z.email()).optional(),
  phone: z
    .string()
    .trim()
    .regex(PHONE, 'Use the international format, e.g. +919876543210')
    .optional(),
  companyId: z.uuid().nullable().optional(),
  ownerId: z.uuid().optional(),
});
export type CreateContactBody = z.infer<typeof CreateContactBody>;

export const UpdateContactBody = CreateContactBody.partial();
export type UpdateContactBody = z.infer<typeof UpdateContactBody>;
