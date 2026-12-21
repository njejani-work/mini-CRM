import { Router } from 'express';
import {
  CompanyIdParams,
  CreateCompanyBody,
  ListCompaniesQuery,
  UpdateCompanyBody,
} from './companies.schema.js';
import {
  createCompany,
  deleteCompany,
  getCompany,
  listCompanies,
  updateCompany,
} from './companies.service.js';

export const companiesRouter = Router();

companiesRouter.get('/', async (req, res) => {
  const query = ListCompaniesQuery.parse(req.query);
  res.json(await listCompanies(req.orgId, query));
});

companiesRouter.get('/:id', async (req, res) => {
  const { id } = CompanyIdParams.parse(req.params);
  res.json(await getCompany(req.orgId, id));
});

companiesRouter.post('/', async (req, res) => {
  const body = CreateCompanyBody.parse(req.body);
  const company = await createCompany(req.orgId, req.userId, body);
  res.status(201).json(company);
});

companiesRouter.patch('/:id', async (req, res) => {
  const { id } = CompanyIdParams.parse(req.params);
  const body = UpdateCompanyBody.parse(req.body);
  res.json(await updateCompany(req.orgId, req.userId, id, body));
});

companiesRouter.delete('/:id', async (req, res) => {
  const { id } = CompanyIdParams.parse(req.params);
  await deleteCompany(req.orgId, req.userId, id);
  res.status(204).end();
});
