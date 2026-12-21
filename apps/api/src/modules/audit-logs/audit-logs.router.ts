import { Router } from 'express';
import { requireRole } from '../../middleware/require-role.js';
import { ListAuditLogsQuery } from './audit-logs.schema.js';
import { listAuditLogs } from './audit-logs.service.js';

export const auditLogsRouter = Router();

auditLogsRouter.use(requireRole('owner', 'admin'));

auditLogsRouter.get('/', async (req, res) => {
  const query = ListAuditLogsQuery.parse(req.query);
  res.json(await listAuditLogs(req.orgId, query));
});
