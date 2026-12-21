import type { RequestHandler } from 'express';
import type { UserRole } from '../generated/prisma/client.js';
import { HttpError } from '../lib/http-error.js';

// Factory: requireRole('owner', 'admin') returns a middleware that allows only those roles.
// Must run after requireAuth, which sets req.role.
export const requireRole =
  (...roles: UserRole[]): RequestHandler =>
  (req, _res, next) => {
    if (!roles.includes(req.role)) {
      throw new HttpError(
        403,
        'FORBIDDEN',
        'You do not have permission to do this',
      );
    }
    next();
  };
