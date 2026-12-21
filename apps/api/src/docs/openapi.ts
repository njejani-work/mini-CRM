import {
  OpenAPIRegistry,
  OpenApiGeneratorV3,
  type RouteConfig,
} from '@asteasolutions/zod-to-openapi';
import type { ZodType } from 'zod';
import {
  ActivityIdParams,
  CreateActivityBody,
  ListActivitiesQuery,
  UpdateActivityBody,
} from '../modules/activities/activities.schema.js';
import { ListAuditLogsQuery } from '../modules/audit-logs/audit-logs.schema.js';
import {
  AcceptInviteBody,
  ForgotPasswordBody,
  LoginBody,
  ResetPasswordBody,
  SignupBody,
} from '../modules/auth/auth.schema.js';
import {
  CompanyIdParams,
  CreateCompanyBody,
  ListCompaniesQuery,
  UpdateCompanyBody,
} from '../modules/companies/companies.schema.js';
import {
  ContactIdParams,
  CreateContactBody,
  ListContactsQuery,
  UpdateContactBody,
} from '../modules/contacts/contacts.schema.js';
import {
  CreateDealBody,
  DealIdParams,
  ListDealsQuery,
  MoveStageBody,
  UpdateDealBody,
} from '../modules/deals/deals.schema.js';
import {
  CreateInvitationBody,
  InvitationIdParams,
} from '../modules/invitations/invitations.schema.js';
import {
  CreateTaskBody,
  ListTasksQuery,
  TaskIdParams,
  UpdateTaskBody,
} from '../modules/tasks/tasks.schema.js';
import { ChangeRoleBody, MemberIdParams } from '../modules/team/team.schema.js';

const registry = new OpenAPIRegistry();

// The session cookie is set by POST /api/auth/login (run it first in this page).
// Then click Authorize and paste the csrfToken from the login response.
registry.registerComponent('securitySchemes', 'session', {
  type: 'apiKey',
  in: 'cookie',
  name: 'sid',
});
registry.registerComponent('securitySchemes', 'csrf', {
  type: 'apiKey',
  in: 'header',
  name: 'x-csrf-token',
});

const json = (schema: ZodType) => ({
  content: { 'application/json': { schema } },
});
const ok = (description: string) => ({ description });
const common = {
  400: ok('Validation failed'),
  401: ok('Not signed in'),
  403: ok('Not allowed, or missing CSRF token'),
  404: ok('Not found in this workspace'),
};

// One line per endpoint: method, path, tag, summary, request, success status
function add(
  method: RouteConfig['method'],
  path: string,
  tag: string,
  summary: string,
  request: RouteConfig['request'] = {},
  status = 200,
  isPublic = false,
) {
  registry.registerPath({
    method,
    path,
    tags: [tag],
    summary,
    request,
    responses: { [status]: ok('Success'), ...common },
    ...(isPublic && { security: [] }),
  });
}

// ---- Auth (public) ----
add(
  'post',
  '/api/auth/signup',
  'Auth',
  'Create a workspace and its owner',
  { body: json(SignupBody) },
  201,
  true,
);
add(
  'post',
  '/api/auth/login',
  'Auth',
  'Sign in; returns the CSRF token',
  { body: json(LoginBody) },
  200,
  true,
);
add('post', '/api/auth/logout', 'Auth', 'Sign out', {}, 204, true);
add('get', '/api/auth/me', 'Auth', 'The signed-in user and CSRF token');
add(
  'post',
  '/api/auth/accept-invite',
  'Auth',
  'Join a workspace from an invitation',
  { body: json(AcceptInviteBody) },
  201,
  true,
);
add(
  'post',
  '/api/auth/forgot-password',
  'Auth',
  'Email a reset link',
  { body: json(ForgotPasswordBody) },
  204,
  true,
);
add(
  'post',
  '/api/auth/reset-password',
  'Auth',
  'Set a new password from the link',
  { body: json(ResetPasswordBody) },
  204,
  true,
);

// ---- Companies ----
add('get', '/api/companies', 'Companies', 'List companies', {
  query: ListCompaniesQuery,
});
add('get', '/api/companies/{id}', 'Companies', 'Get one company', {
  params: CompanyIdParams,
});
add(
  'post',
  '/api/companies',
  'Companies',
  'Create a company',
  { body: json(CreateCompanyBody) },
  201,
);
add('patch', '/api/companies/{id}', 'Companies', 'Update a company', {
  params: CompanyIdParams,
  body: json(UpdateCompanyBody),
});
add(
  'delete',
  '/api/companies/{id}',
  'Companies',
  'Delete a company',
  { params: CompanyIdParams },
  204,
);

// ---- Contacts ----
add('get', '/api/contacts', 'Contacts', 'List contacts', {
  query: ListContactsQuery,
});
add('get', '/api/contacts/{id}', 'Contacts', 'Get one contact', {
  params: ContactIdParams,
});
add(
  'get',
  '/api/contacts/{id}/activities',
  'Contacts',
  "A contact's timeline",
  { params: ContactIdParams },
);
add(
  'post',
  '/api/contacts',
  'Contacts',
  'Create a contact',
  { body: json(CreateContactBody) },
  201,
);
add('patch', '/api/contacts/{id}', 'Contacts', 'Update a contact', {
  params: ContactIdParams,
  body: json(UpdateContactBody),
});
add(
  'delete',
  '/api/contacts/{id}',
  'Contacts',
  'Delete a contact',
  { params: ContactIdParams },
  204,
);

// ---- Deals ----
add('get', '/api/deals', 'Deals', 'List deals', { query: ListDealsQuery });
add('get', '/api/deals/{id}', 'Deals', 'Get one deal', {
  params: DealIdParams,
});
add('get', '/api/deals/{id}/activities', 'Deals', "A deal's timeline", {
  params: DealIdParams,
});
add(
  'post',
  '/api/deals',
  'Deals',
  'Create a deal (value in paise)',
  { body: json(CreateDealBody) },
  201,
);
add('patch', '/api/deals/{id}', 'Deals', 'Update a deal', {
  params: DealIdParams,
  body: json(UpdateDealBody),
});
add('patch', '/api/deals/{id}/stage', 'Deals', 'Move a deal to another stage', {
  params: DealIdParams,
  body: json(MoveStageBody),
});
add(
  'delete',
  '/api/deals/{id}',
  'Deals',
  'Delete a deal',
  { params: DealIdParams },
  204,
);

// ---- Activities ----
add('get', '/api/activities', 'Activities', 'List activities', {
  query: ListActivitiesQuery,
});
add('get', '/api/activities/{id}', 'Activities', 'Get one activity', {
  params: ActivityIdParams,
});
add(
  'post',
  '/api/activities',
  'Activities',
  'Log a note, call, email or meeting',
  { body: json(CreateActivityBody) },
  201,
);
add('patch', '/api/activities/{id}', 'Activities', 'Update an activity', {
  params: ActivityIdParams,
  body: json(UpdateActivityBody),
});
add(
  'delete',
  '/api/activities/{id}',
  'Activities',
  'Delete an activity',
  { params: ActivityIdParams },
  204,
);

// ---- Tasks ----
add('get', '/api/tasks', 'Tasks', 'List tasks', { query: ListTasksQuery });
add('get', '/api/tasks/{id}', 'Tasks', 'Get one task', {
  params: TaskIdParams,
});
add(
  'post',
  '/api/tasks',
  'Tasks',
  'Create a task',
  { body: json(CreateTaskBody) },
  201,
);
add('patch', '/api/tasks/{id}', 'Tasks', 'Update a task', {
  params: TaskIdParams,
  body: json(UpdateTaskBody),
});
add('post', '/api/tasks/{id}/complete', 'Tasks', 'Mark done (idempotent)', {
  params: TaskIdParams,
});
add('post', '/api/tasks/{id}/reopen', 'Tasks', 'Mark not done (idempotent)', {
  params: TaskIdParams,
});
add(
  'delete',
  '/api/tasks/{id}',
  'Tasks',
  'Delete a task',
  { params: TaskIdParams },
  204,
);

// ---- Dashboard ----
add(
  'get',
  '/api/dashboard',
  'Dashboard',
  'Pipeline, won this month, overdue tasks',
);

// ---- Team ----
add('get', '/api/team', 'Team', 'Members of this workspace');
add('patch', '/api/team/{id}/role', 'Team', 'Change a role (owner only)', {
  params: MemberIdParams,
  body: json(ChangeRoleBody),
});
add(
  'delete',
  '/api/team/{id}',
  'Team',
  'Remove a member (owner or admin)',
  { params: MemberIdParams },
  204,
);

// ---- Invitations (owner or admin) ----
add('get', '/api/invitations', 'Invitations', 'Pending invitations');
add(
  'post',
  '/api/invitations',
  'Invitations',
  'Invite someone by email',
  { body: json(CreateInvitationBody) },
  201,
);
add(
  'delete',
  '/api/invitations/{id}',
  'Invitations',
  'Revoke an invitation',
  { params: InvitationIdParams },
  204,
);

// ---- Audit logs (owner or admin) ----
add('get', '/api/audit-logs', 'Audit logs', 'Who changed what', {
  query: ListAuditLogsQuery,
});

export function buildOpenApiDocument() {
  return new OpenApiGeneratorV3(registry.definitions).generateDocument({
    openapi: '3.0.0',
    info: { title: 'Mini CRM API', version: '0.2.0' },
    security: [{ session: [], csrf: [] }],
  });
}
