import type { RequestHandler } from 'express';
import { HttpError } from '../lib/http-error.js';
import { findSession, SESSION_COOKIE } from '../lib/sessions.js';

// Replaces devOrgContext: the workspace and user now come from the session, not from headers
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token: unknown = req.cookies[SESSION_COOKIE];
  if (typeof token !== 'string' || token === '') {
    throw new HttpError(401, 'NOT_SIGNED_IN', 'Sign in to continue');
  }

  const session = await findSession(token);
  if (!session) {
    throw new HttpError(
      401,
      'SESSION_EXPIRED',
      'Your session has ended, sign in again',
    );
  }

  req.userId = session.user.id;
  req.orgId = session.user.organizationId;
  req.role = session.user.role;
  req.csrfToken = session.csrfToken;
  next();
};
