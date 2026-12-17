import type { RequestHandler } from 'express';
import { z } from 'zod';
import { HttpError } from '../lib/http-error.js';

const Id = z.uuid();

// DEVELOPMENT ONLY. Phase 3 replaces both headers with the logged-in user's session.
export const devOrgContext: RequestHandler = (req, _res, next) => {
  const org = Id.safeParse(req.header('x-org-id'));
  if (!org.success) {
    throw new HttpError(
      400,
      'NO_WORKSPACE',
      'Send a valid workspace ID in the x-org-id header',
    );
  }
  req.orgId = org.data;

  // Optional: who is acting. Needed to log activities (they have an author).
  const userHeader = req.header('x-user-id');
  if (userHeader !== undefined) {
    const user = Id.safeParse(userHeader);
    if (!user.success) {
      throw new HttpError(400, 'BAD_USER', 'x-user-id must be a valid user ID');
    }
    req.userId = user.data;
  }
  next();
};
