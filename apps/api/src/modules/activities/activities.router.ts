import { Router } from 'express';
import {
  ActivityIdParams,
  CreateActivityBody,
  ListActivitiesQuery,
  UpdateActivityBody,
} from './activities.schema.js';
import {
  createActivity,
  deleteActivity,
  getActivity,
  listActivities,
  updateActivity,
} from './activities.service.js';

export const activitiesRouter = Router();

activitiesRouter.get('/', async (req, res) => {
  const query = ListActivitiesQuery.parse(req.query);
  res.json(await listActivities(req.orgId, query));
});

activitiesRouter.get('/:id', async (req, res) => {
  const { id } = ActivityIdParams.parse(req.params);
  res.json(await getActivity(req.orgId, id));
});

activitiesRouter.post('/', async (req, res) => {
  const body = CreateActivityBody.parse(req.body);
  res.status(201).json(await createActivity(req.orgId, req.userId, body));
});

activitiesRouter.patch('/:id', async (req, res) => {
  const { id } = ActivityIdParams.parse(req.params);
  const body = UpdateActivityBody.parse(req.body);
  res.json(await updateActivity(req.orgId, id, body));
});

activitiesRouter.delete('/:id', async (req, res) => {
  const { id } = ActivityIdParams.parse(req.params);
  await deleteActivity(req.orgId, id);
  res.status(204).end();
});
