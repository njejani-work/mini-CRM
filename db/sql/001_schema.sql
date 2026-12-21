CREATE TABLE organizations (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE companies (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name            text NOT NULL,
  website         text,
  industry        text,
  gstin           varchar(15),
  city            text,
  state           text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX companies_org_name_idx ON companies (organization_id, name);
CREATE INDEX companies_org_gstin_idx ON companies (organization_id, gstin);

CREATE TABLE users (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name            text NOT NULL,
  phone           text,
  email           text NOT NULL UNIQUE,
  password_hash   text NOT NULL,
  role            text NOT NULL DEFAULT 'member' CHECK (role IN ('owner','admin','member')),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX users_org_id_idx ON users (organization_id);

CREATE TABLE contacts (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  company_id        uuid REFERENCES companies(id) ON DELETE SET NULL,
  first_name        text NOT NULL,
  last_name         text,
  email             text,
  phone             text, --[note: 'International format, e.g. +919876543210']
  owner_id          uuid REFERENCES users(id),
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX contacts_org_id_idx ON contacts (organization_id);
CREATE INDEX contacts_company_id_idx ON contacts (company_id);

CREATE TABLE deals (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  company_id        uuid REFERENCES companies(id) ON DELETE SET NULL,
  contact_id        uuid REFERENCES contacts(id) ON DELETE SET NULL,
  title             text NOT NULL,
  value_paise       bigint NOT NULL DEFAULT 0 CHECK (value_paise >= 0), --[note: 'INR in paise, never negative'],
  stage             text NOT NULL DEFAULT 'lead' CHECK (stage IN ('lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost')),
  expected_close    date,
  owner_id          uuid REFERENCES users(id),
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX deals_org_stage_idx ON deals (organization_id, stage);
CREATE INDEX deals_company_expected_close_idx ON deals (company_id, expected_close);

CREATE TABLE activities (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  type              text NOT NULL CHECK (type IN ('call', 'meeting', 'email', 'note', 'whatsapp')),
  body              text NOT NULL,
  occurred_at       timestamptz NOT NULL DEFAULT now(),
  contact_id        uuid REFERENCES contacts(id) ON DELETE SET NULL,
  deal_id           uuid REFERENCES deals(id) ON DELETE SET NULL,
  author_id         uuid REFERENCES users(id),
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activities_org_contact_idx ON activities (organization_id, contact_id, occurred_at);
CREATE INDEX activities_org_deal_idx ON activities (organization_id, deal_id, occurred_at);

CREATE TABLE tasks (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title             text NOT NULL,
  due_at            timestamptz,
  done_at           timestamptz,
  assignee_id       uuid REFERENCES users(id),
  contact_id        uuid REFERENCES contacts(id) ON DELETE SET NULL,
  deal_id           uuid REFERENCES deals(id) ON DELETE SET NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tasks_org_assignee_idx ON tasks (organization_id, assignee_id, due_at);

CREATE TABLE audit_logs (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  actor_id          uuid REFERENCES users(id),
  action            text NOT NULL, --[note: 'create, update or delete']
  entity            text NOT NULL, --[note: 'For example: deal, contact']
  entity_id         uuid NOT NULL,
  changes           jsonb NOT NULL, --[note: 'Old and new values of the changed fields']
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_logs_org_entity_idx ON audit_logs (organization_id, entity, entity_id);
CREATE INDEX audit_logs_org_actor_idx ON audit_logs (organization_id, actor_id,created_at);