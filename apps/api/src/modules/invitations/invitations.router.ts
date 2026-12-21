import { Router } from 'express';
import { requireRole } from '../../middleware/require-role.js';
import {
  CreateInvitationBody,
  InvitationIdParams,
} from './invitations.schema.js';
import {
  createInvitation,
  listPendingInvitations,
  revokeInvitation,
} from './invitations.service.js';

export const invitationsRouter = Router();

// Only owners and admins manage invitations
invitationsRouter.use(requireRole('owner', 'admin'));

invitationsRouter.get('/', async (req, res) => {
  res.json({ data: await listPendingInvitations(req.orgId) });
});

invitationsRouter.post('/', async (req, res) => {
  const body = CreateInvitationBody.parse(req.body);
  res
    .status(201)
    .json(await createInvitation(req.orgId, req.userId, req.role, body));
});

invitationsRouter.delete('/:id', async (req, res) => {
  const { id } = InvitationIdParams.parse(req.params);
  await revokeInvitation(req.orgId, req.userId, id);
  res.status(204).end();
});
