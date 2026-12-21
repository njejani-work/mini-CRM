import type { Deal, DealStage, Task } from '@/lib/types';

// Small builders so each test spells out only the fields it cares about

export const deal = (
  title: string,
  stage: DealStage,
  extra: Partial<Deal> = {},
): Deal => ({
  id: crypto.randomUUID(),
  title,
  valuePaise: 10_000_000,
  stage,
  expectedClose: null,
  companyId: null,
  contactId: null,
  ownerId: null,
  company: null,
  contact: null,
  owner: null,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  ...extra,
});

export const task = (title: string, extra: Partial<Task> = {}): Task => ({
  id: crypto.randomUUID(),
  title,
  description: null,
  dueAt: null,
  doneAt: null,
  assigneeId: null,
  contactId: null,
  dealId: null,
  assignee: null,
  contact: null,
  deal: null,
  ...extra,
});
