import { OpenAPIRegistry, OpenApiGeneratorV3 } from '@asteasolutions/zod-to-openapi';
import {
  CompanyIdParams,
  CreateCompanyBody,
  ListCompaniesQuery,
  UpdateCompanyBody,
} from '../modules/companies/companies.schema.js';
import {
  CreateDealBody,
  DealIdParams,
  ListDealsQuery,
  MoveStageBody,
} from '../modules/deals/deals.schema.js';

const registry = new OpenAPIRegistry();

// The two development headers, shown as an "Authorize" button in Swagger UI
registry.registerComponent('securitySchemes', 'orgId', {
  type: 'apiKey',
  in: 'header',
  name: 'x-org-id',
});
registry.registerComponent('securitySchemes', 'userId', {
  type: 'apiKey',
  in: 'header',
  name: 'x-user-id',
});

const json = <T>(schema: T) => ({ content: { 'application/json': { schema } } });
const errors = {
  400: { description: 'Validation failed' },
  404: { description: 'Not found in this workspace' },
};

// ---- Companies ----
registry.registerPath({
  method: 'get',
  path: '/api/companies',
  tags: ['Companies'],
  summary: 'List companies',
  request: { query: ListCompaniesQuery },
  responses: { 200: { description: 'A page of companies' }, 400: errors[400] },
});
registry.registerPath({
  method: 'get',
  path: '/api/companies/{id}',
  tags: ['Companies'],
  summary: 'Get one company',
  request: { params: CompanyIdParams },
  responses: { 200: { description: 'The company' }, ...errors },
});
registry.registerPath({
  method: 'post',
  path: '/api/companies',
  tags: ['Companies'],
  summary: 'Create a company',
  request: { body: json(CreateCompanyBody) },
  responses: { 201: { description: 'Created' }, 400: errors[400] },
});
registry.registerPath({
  method: 'patch',
  path: '/api/companies/{id}',
  tags: ['Companies'],
  summary: 'Update a company',
  request: { params: CompanyIdParams, body: json(UpdateCompanyBody) },
  responses: { 200: { description: 'Updated' }, ...errors },
});
registry.registerPath({
  method: 'delete',
  path: '/api/companies/{id}',
  tags: ['Companies'],
  summary: 'Delete a company',
  request: { params: CompanyIdParams },
  responses: { 204: { description: 'Deleted' }, 404: errors[404] },
});

// ---- Deals ----
registry.registerPath({
  method: 'get',
  path: '/api/deals',
  tags: ['Deals'],
  summary: 'List deals',
  request: { query: ListDealsQuery },
  responses: { 200: { description: 'A page of deals' }, 400: errors[400] },
});
registry.registerPath({
  method: 'post',
  path: '/api/deals',
  tags: ['Deals'],
  summary: 'Create a deal (value in paise)',
  request: { body: json(CreateDealBody) },
  responses: { 201: { description: 'Created' }, ...errors },
});
registry.registerPath({
  method: 'patch',
  path: '/api/deals/{id}/stage',
  tags: ['Deals'],
  summary: 'Move a deal to another stage',
  request: { params: DealIdParams, body: json(MoveStageBody) },
  responses: { 200: { description: 'Moved' }, ...errors },
});

export function buildOpenApiDocument() {
  return new OpenApiGeneratorV3(registry.definitions).generateDocument({
    openapi: '3.0.0',
    info: { title: 'Mini CRM API', version: '0.1.0' },
    security: [{ orgId: [] }],
  });
}

/*
Step 5: add the other modules. Copy the pattern for each endpoint below. On POST /api/activities, add security: [{ orgId: [], userId: [] }] so Swagger sends x-user-id too.
Module
Endpoints to register
Contacts
GET /api/contacts, GET /api/contacts/{id}, GET /api/contacts/{id}/activities, POST, PATCH /{id}, DELETE /{id}
Deals
add GET /api/deals/{id}, GET /api/deals/{id}/activities, PATCH /{id}, DELETE /{id}
Activities
GET, GET /{id}, POST, PATCH /{id}, DELETE /{id}
Tasks
GET, GET /{id}, POST, PATCH /{id}, DELETE /{id}, POST /{id}/complete, POST /{id}/reopen
Dashboard
GET /api/dashboard
Audit logs
GET /api/audit-logs

*/