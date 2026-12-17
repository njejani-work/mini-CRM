import { prisma } from '../../db.js';
import { HttpError } from '../../lib/http-error.js';
import type {
  CreateCompanyBody,
  ListCompaniesQuery,
  UpdateCompanyBody,
} from './companies.schema.js';

export async function listCompanies(orgId: string, query: ListCompaniesQuery) {
  const where = {
    organizationId: orgId,
    ...(query.q && {
      name: { contains: query.q, mode: 'insensitive' as const },
    }),
  };
  const [data, total] = await prisma.$transaction([
    prisma.company.findMany({
      where,
      orderBy: { [query.sort]: 'asc' },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    prisma.company.count({ where }),
  ]);
  return { data, page: query.page, pageSize: query.pageSize, total };
}

export async function getCompany(orgId: string, id: string) {
  const company = await prisma.company.findFirst({
    where: { id, organizationId: orgId },
  });
  if (!company) throw new HttpError(404, 'NOT_FOUND', 'Company not found.');

  return company;
}

export async function createCompany(orgId: string, body: CreateCompanyBody) {
  return prisma.company.create({
    data: { ...body, organizationId: orgId },
  });
}

export async function updateCompany(
  orgId: string,
  id: string,
  body: UpdateCompanyBody,
) {
  await getCompany(orgId, id);
  return prisma.company.update({ where: { id }, data: body });
}

export async function deleteCompany(orgId: string, id: string) {
  await getCompany(orgId, id);
  return prisma.company.delete({ where: { id } });
}
