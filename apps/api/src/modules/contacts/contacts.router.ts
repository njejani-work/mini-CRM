import { Router } from 'express';
import { listActivities } from '../activities/activities.service.js';
import { ActivityListPaging } from '../activities/activities.schema.js';
import {
  ContactIdParams,
  CreateContactBody,
  ListContactsQuery,
  UpdateContactBody,
} from './contacts.schema.js';
import {
  createContact,
  deleteContact,
  getContact,
  listContacts,
  updateContact,
} from './contacts.service.js';

export const contactsRouter = Router();

contactsRouter.get('/', async (req, res) => {
  const query = ListContactsQuery.parse(req.query);
  res.json(await listContacts(req.orgId, query));
});

contactsRouter.get('/:id', async (req, res) => {
  const { id } = ContactIdParams.parse(req.params);
  res.json(await getContact(req.orgId, id));
});

contactsRouter.get('/:id/activities', async (req, res) => {
  const { id } = ContactIdParams.parse(req.params);
  await getContact(req.orgId, id);
  const paging = ActivityListPaging.parse(req.query);
  res.json(await listActivities(req.orgId, { ...paging, contactId: id }));
});

contactsRouter.post('/', async (req, res) => {
  const body = CreateContactBody.parse(req.body);
  res.status(201).json(await createContact(req.orgId, req.userId, body));
});

contactsRouter.patch('/:id', async (req, res) => {
  const { id } = ContactIdParams.parse(req.params);
  const body = UpdateContactBody.parse(req.body);
  res.json(await updateContact(req.orgId, req.userId, id, body));
});

contactsRouter.delete('/:id', async (req, res) => {
  const { id } = ContactIdParams.parse(req.params);
  await deleteContact(req.orgId, req.userId, id);
  res.status(204).end();
});
