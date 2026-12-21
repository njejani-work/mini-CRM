import { Router } from 'express';
import { ActivityListPaging } from '../activities/activities.schema.js';
import { listActivities } from '../activities/activities.service.js';
import {
  CreateDealBody,
  DealIdParams,
  ListDealsQuery,
  MoveStageBody,
  UpdateDealBody,
} from './deals.schema.js';
import {
  createDeal,
  deleteDeal,
  getDeal,
  listDeals,
  updateDeal,
} from './deals.service.js';

export const dealsRouter = Router();

dealsRouter.get('/', async (req, res) => {
  const query = ListDealsQuery.parse(req.query);
  res.json(await listDeals(req.orgId, query));
});

dealsRouter.get('/:id', async (req, res) => {
  const { id } = DealIdParams.parse(req.params);
  res.json(await getDeal(req.orgId, id));
});

dealsRouter.get('/:id/activities', async (req, res) => {
  const { id } = DealIdParams.parse(req.params);
  await getDeal(req.orgId, id);
  const paging = ActivityListPaging.parse(req.query);
  res.json(await listActivities(req.orgId, { ...paging, dealId: id }));
});

dealsRouter.post('/', async (req, res) => {
  const body = CreateDealBody.parse(req.body);
  res.status(201).json(await createDeal(req.orgId, req.userId, body));
});

dealsRouter.patch('/:id', async (req, res) => {
  const { id } = DealIdParams.parse(req.params);
  const body = UpdateDealBody.parse(req.body);
  res.json(await updateDeal(req.orgId, req.userId, id, body));
});

// Pipeline board: drag a deal to another column
dealsRouter.patch('/:id/stage', async (req, res) => {
  const { id } = DealIdParams.parse(req.params);
  const { stage } = MoveStageBody.parse(req.body);
  res.json(await updateDeal(req.orgId, req.userId, id, { stage }));
});

dealsRouter.delete('/:id', async (req, res) => {
  const { id } = DealIdParams.parse(req.params);
  await deleteDeal(req.orgId, req.userId, id);
  res.status(204).end();
});
