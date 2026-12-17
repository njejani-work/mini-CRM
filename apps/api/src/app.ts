import helmet from 'helmet';
import express from 'express';
import { pinoHttp } from 'pino-http';
import { errorHandler } from './middleware/error-handler.js';
import { notFound } from './middleware/not-found.js';
import { devOrgContext } from './middleware/dev-org-context.js';
import { config } from './config.js';
import { activitiesRouter } from './modules/activities/activities.router.js';
import { auditLogsRouter } from './modules/audit-logs/audit-logs.router.js';
import { companiesRouter } from './modules/companies/companies.router.js';
import { contactsRouter } from './modules/contacts/contacts.router.js';
import { dashboardRouter } from './modules/dashboard/dashboard.router.js';
import { dealsRouter } from './modules/deals/deals.router.js';
import { tasksRouter } from './modules/tasks/tasks.router.js';
import swaggerUi from 'swagger-ui-express';
import { buildOpenApiDocument } from './docs/openapi.js';

export const app = express();
app.use(helmet());
app.use(express.json({ limit: '100kb' }));
app.use(pinoHttp({ enabled: config.NODE_ENV !== 'test' }));

//Public: no workspace needed
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

//Everything below needs a workspace context
// API docs, development only
if (config.NODE_ENV !== 'production') {
  const openApiDoc = buildOpenApiDocument();
  app.get('/api/docs.json', (_req, res) => {
    res.json(openApiDoc);
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiDoc));
}

app.use('/api', devOrgContext);
app.use('/api/companies', companiesRouter);
app.use('/api/contacts', contactsRouter);
app.use('/api/deals', dealsRouter);
app.use('/api/activities', activitiesRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/audit-logs', auditLogsRouter);

//Temporary route to see it working
app.get('/api/whoami', (req, res) => {
  res.json({ orgId: req.orgId, userId: req.userId });
});

app.use(notFound); // nothing matched: create a 404 error
app.use(errorHandler); // every error leaves through here
