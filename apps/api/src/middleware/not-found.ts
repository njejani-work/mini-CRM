import type { RequestHandler } from 'express';
import { HttpError } from '../lib/http-error.js';

export const notFound: RequestHandler = (req, _res, next) => {
  next(
    new HttpError(
      404,
      'Route_Not_Found',
      `No route for ${req.method} ${req.path}`,
    ),
  );
};
