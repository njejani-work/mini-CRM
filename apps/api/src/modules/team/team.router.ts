import { Router } from 'express';
import { requireRole } from '../../middleware/require-role.js';
import { ChangeRoleBody, MemberIdParams } from './team.schema.js';
import { changeRole, listMembers, removeMember } from './team.service.js';

export const teamRouter = Router();

// Everyone in the workspace can see who's in it
teamRouter.get('/', async (req, res) => {
  res.json({ data: await listMembers(req.orgId) });
});

teamRouter.patch('/:id/role', requireRole('owner'), async (req, res) => {
  const { id } = MemberIdParams.parse(req.params);
  const body = ChangeRoleBody.parse(req.body);
  res.json(await changeRole(req.orgId, req.userId, id, body));
});

teamRouter.delete('/:id', requireRole('owner', 'admin'), async (req, res) => {
  const { id } = MemberIdParams.parse(req.params);
  await removeMember(req.orgId, req.userId, req.role, id);
  res.status(204).end();
});
