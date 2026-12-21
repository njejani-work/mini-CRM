import { Router } from 'express';
import {
  CreateTaskBody,
  ListTasksQuery,
  TaskIdParams,
  UpdateTaskBody,
} from './tasks.schema.js';
import {
  createTask,
  deleteTask,
  getTask,
  listTasks,
  setTaskDone,
  updateTask,
} from './tasks.service.js';

export const tasksRouter = Router();

tasksRouter.get('/', async (req, res) => {
  const query = ListTasksQuery.parse(req.query);
  res.json(await listTasks(req.orgId, query));
});

tasksRouter.get('/:id', async (req, res) => {
  const { id } = TaskIdParams.parse(req.params);
  res.json(await getTask(req.orgId, id));
});

tasksRouter.post('/', async (req, res) => {
  const body = CreateTaskBody.parse(req.body);
  res.status(201).json(await createTask(req.orgId, body));
});

tasksRouter.patch('/:id', async (req, res) => {
  const { id } = TaskIdParams.parse(req.params);
  const body = UpdateTaskBody.parse(req.body);
  res.json(await updateTask(req.orgId, id, body));
});

tasksRouter.post('/:id/complete', async (req, res) => {
  const { id } = TaskIdParams.parse(req.params);
  res.json(await setTaskDone(req.orgId, id, true));
});

tasksRouter.post('/:id/reopen', async (req, res) => {
  const { id } = TaskIdParams.parse(req.params);
  res.json(await setTaskDone(req.orgId, id, false));
});

tasksRouter.delete('/:id', async (req, res) => {
  const { id } = TaskIdParams.parse(req.params);
  await deleteTask(req.orgId, id);
  res.status(204).end();
});
