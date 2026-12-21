// Shapes the API sends back. Dates arrive as ISO strings; money as whole paise.

export type Page<T> = {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
};

export type Ref = { id: string; name: string };
export type ContactRef = {
  id: string;
  firstName: string;
  lastName: string | null;
};

export type Company = {
  id: string;
  name: string;
  website: string | null;
  industry: string | null;
  gstin: string | null;
  city: string | null;
  state: string | null;
  createdAt: string;
};

export type Contact = {
  id: string;
  firstName: string;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  companyId: string | null;
  ownerId: string | null;
  company: Ref | null;
  createdAt: string;
};

export const DEAL_STAGES = [
  'lead',
  'qualified',
  'proposal',
  'won',
  'lost',
] as const;
export type DealStage = (typeof DEAL_STAGES)[number];

export type Deal = {
  id: string;
  title: string;
  valuePaise: number;
  stage: DealStage;
  expectedClose: string | null; // 'YYYY-MM-DDT00:00:00.000Z' (a date with no time)
  companyId: string | null;
  contactId: string | null;
  ownerId: string | null;
  company: Ref | null;
  contact: ContactRef | null;
  owner: Ref | null;
  createdAt: string;
  updatedAt: string;
};

export const ACTIVITY_TYPES = ['note', 'call', 'email', 'meeting'] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export type Activity = {
  id: string;
  type: ActivityType;
  body: string;
  occurredAt: string;
  contactId: string | null;
  dealId: string | null;
  author: Ref;
};

export type Task = {
  id: string;
  title: string;
  description: string | null;
  dueAt: string | null;
  doneAt: string | null;
  assigneeId: string | null;
  contactId: string | null;
  dealId: string | null;
  assignee: Ref | null;
  contact: ContactRef | null;
  deal: { id: string; title: string } | null;
};

export type Member = {
  id: string;
  name: string;
  email: string;
  role: 'owner' | 'admin' | 'member';
  createdAt: string;
};

export type Invitation = {
  id: string;
  email: string;
  role: 'admin' | 'member';
  expiresAt: string;
  createdAt: string;
  invitedBy: Ref;
};

export type Dashboard = {
  pipeline: { stage: DealStage; count: number; valuePaise: number }[];
  openPipelinePaise: number;
  wonThisMonth: { count: number; valuePaise: number };
  overdueTasks: number;
};

export type AuditEntry = {
  id: string;
  action: 'create' | 'update' | 'delete' | string;
  entity: string;
  entityId: string;
  changes: Record<string, unknown> | null;
  createdAt: string;
  actor: Ref | null;
};
