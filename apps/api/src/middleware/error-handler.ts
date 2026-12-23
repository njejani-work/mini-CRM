import { ErrorRequestHandler } from 'express';
import { HttpError } from '../lib/http-error.js';
import { ZodError } from 'zod';
import { Prisma } from '../generated/prisma/client.js';

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_FAILED',
        message: 'Invalid request',
        details: err.issues.map((issue) => ({
          path: issue.path.map(String).join('.'),
          message: issue.message,
        })),
      },
    });
    return;
  }
  if (err instanceof HttpError) {
    res
      .status(err.status)
      .json({ error: { code: err.code, message: err.message } });
    return;
  }
  if (err.type === 'entity.parse.failed') {
    res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Request body is not valid JSON',
      },
    });
    return;
  }
  if (err.type === 'entity.too.large') {
    res.status(413).json({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request body is too large',
      },
    });
    return;
  }
  if (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    err.code === 'P2002'
  ) {
    res.status(409).json({
      error: {
        code: 'CONFLICT',
        message: 'A record with these details already exists',
      },
    });
    return;
  }

  // A record needed for an update or delete was not found
  if (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    err.code === 'P2025'
  ) {
    res
      .status(404)
      .json({ error: { code: 'NOT_FOUND', message: 'Record not found' } });
    return;
  }
  // A linked record (foreign key) does not exist
  if (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    err.code === 'P2003'
  ) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_FAILED',
        message: 'A linked record does not exist',
      },
    });
    return;
  }

  req.log.error({ err }, 'unhandled error');
  res
    .status(500)
    .json({ error: { code: 'INTERNAL', message: 'Something went wrong', requestId: req.id } });
};
