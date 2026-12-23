import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { config } from './config.js';
import { buildOpenApiDocument } from './docs/openapi.js';
import { errorHandler } from './middleware/error-handler.js';
import { notFound } from './middleware/not-found.js';
import { requireAuth } from './middleware/require-auth.js';
import { requireCsrf } from './middleware/require-csrf.js';
import { activitiesRouter } from './modules/activities/activities.router.js';
import { auditLogsRouter } from './modules/audit-logs/audit-logs.router.js';
import { authRouter } from './modules/auth/auth.router.js';
import { companiesRouter } from './modules/companies/companies.router.js';
import { contactsRouter } from './modules/contacts/contacts.router.js';
import { dashboardRouter } from './modules/dashboard/dashboard.router.js';
import { dealsRouter } from './modules/deals/deals.router.js';
import { invitationsRouter } from './modules/invitations/invitations.router.js';
import { tasksRouter } from './modules/tasks/tasks.router.js';
import { teamRouter } from './modules/team/team.router.js';
import { serveWebApp } from './web-app.js';
import { randomUUID } from 'node:crypto';

export const app = express();

// Behind the host's proxy, trust that many hops (TRUST_PROXY, default 1) so req.ip is the real client
if (config.NODE_ENV === 'production') {
  app.set('trust proxy', config.TRUST_PROXY);
}

app.use(helmet());
// Only the React app may call the API from a browser, with cookies
app.use(cors({ origin: config.WEB_ORIGIN, credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use(
    pinoHttp({
    enabled: config.NODE_ENV !== 'test',
    redact: ['req.headers.cookie', 'req.headers.authorization', 'req.headers["x-csrf-token"]', 'res.headers["set-cookie"]'],  
    autoLogging: { ignore: (req) => req.url === '/api/health' },                                                              
    customProps: (req) => ({ clientIp: (req as express.Request).ip }),
    genReqId: (_req, res) => {
      const id = randomUUID();
      res.setHeader('X-Request-Id', id);
      return id;
    },
  }),
);

// Public: no sign-in needed
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// API docs, development only
if (config.NODE_ENV !== 'production') {
  const openApiDoc = buildOpenApiDocument();
  app.get('/api/docs.json', (_req, res) => {
    res.json(openApiDoc);
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiDoc));
}

// Public: sign up, log in, log out, invitations, password reset
app.use('/api/auth', authRouter);

// Everything below needs a signed-in user, and a CSRF token on every change
app.use('/api', requireAuth, requireCsrf);
app.use('/api/companies', companiesRouter);
app.use('/api/contacts', contactsRouter);
app.use('/api/deals', dealsRouter);
app.use('/api/activities', activitiesRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/team', teamRouter);
app.use('/api/invitations', invitationsRouter);
app.use('/api/audit-logs', auditLogsRouter);

// Production: the React app's pages and files (does nothing in development)
serveWebApp(app);

app.use(notFound); // nothing matched: create a 404 error
app.use(errorHandler); // every error leaves through here
