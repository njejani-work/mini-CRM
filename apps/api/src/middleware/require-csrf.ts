import { timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { HttpError } from '../lib/http-error.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// Runs after requireAuth. Every request that changes data must echo the session's CSRF token
// in a header. Another website can make the browser send our cookie, but it can't read the token.
export const requireCsrf: RequestHandler = (req, _res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();

  const sent = req.header('x-csrf-token') ?? '';
  const expected = req.csrfToken;
  const ok =
    sent.length === expected.length &&
    timingSafeEqual(Buffer.from(sent), Buffer.from(expected)); // no early exit to time
  if (!ok) {
    throw new HttpError(403, 'CSRF_FAILED', 'Missing or invalid CSRF token');
  }
  next();
};
