import { prisma } from '../db.js';
import { HttpError } from './http-error.js';

// Every ID a client sends must belong to the caller's workspace.
// Each helper looks the record up by ID *and* workspace, and throws 404 otherwise.

export async function ensureCompany(orgId: string, id: string) {
  const found = await prisma.company.findFirst({
    where: { id, organizationId: orgId },
    select: { id: true },
  });
  if (!found) throw new HttpError(404, 'NOT_FOUND', 'Company not found');
}

export async function ensureContact(orgId: string, id: string) {
  const found = await prisma.contact.findFirst({
    where: { id, organizationId: orgId },
    select: { id: true },
  });
  if (!found) throw new HttpError(404, 'NOT_FOUND', 'Contact not found');
}

export async function ensureDeal(orgId: string, id: string) {
  const found = await prisma.deal.findFirst({
    where: { id, organizationId: orgId },
    select: { id: true },
  });
  if (!found) throw new HttpError(404, 'NOT_FOUND', 'Deal not found');
}

export async function ensureUser(orgId: string, id: string) {
  const found = await prisma.user.findFirst({
    where: { id, organizationId: orgId, deactivatedAt: null }, // removed users can't be assigned
    select: { id: true },
  });
  if (!found) throw new HttpError(404, 'NOT_FOUND', 'User not found');
}
