import { z } from 'zod';

export const ListCompaniesQuery = z.object({
  q: z.string().trim().min(1).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.enum(['name', 'createdAt']).default('name'),
});

export type ListCompaniesQuery = z.infer<typeof ListCompaniesQuery>;

export const CompanyIdParams = z.object({ id: z.uuid() });

const GSTIN = /^[0-3][0-9][A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export const CreateCompanyBody = z.object({
  name: z.string().trim().min(1).max(100),
  website: z.url().optional(),
  industry: z.string().trim().max(100).optional(),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(GSTIN, 'Invalid GSTIN')
    .optional(),
  city: z.string().trim().max(50).optional(),
  state: z.string().trim().max(50).optional(),
});

export type CreateCompanyBody = z.infer<typeof CreateCompanyBody>;

export const UpdateCompanyBody = CreateCompanyBody.partial();
export type UpdateCompanyBody = z.infer<typeof UpdateCompanyBody>;
