import type { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '../src/generated/prisma/client.js';
import { errorHandler } from '../src/middleware/error-handler.js';

// Database errors are hard to cause on purpose through the API (the services check first),
// so these call the error handler directly with the error Prisma would throw.

function run(err: unknown) {
  const res = { status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);
  const req = { log: { error: vi.fn() } };
  errorHandler(
    err,
    req as unknown as Request,
    res as unknown as Response,
    (() => {}) as NextFunction,
  );
  return {
    status: res.status.mock.calls[0]?.[0],
    body: res.json.mock.calls[0]?.[0],
    req,
  };
}

const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('database said no', {
    code,
    clientVersion: 'test',
  });

describe('error handler', () => {
  it('turns a duplicate value (P2002) into 409 Conflict', () => {
    const { status, body } = run(prismaError('P2002'));
    expect(status).toBe(409);
    expect(body.error.code).toBe('CONFLICT');
  });

  it('turns a missing record (P2025) into 404', () => {
    const { status, body } = run(prismaError('P2025'));
    expect(status).toBe(404);
    expect(body.error.code).toBe('NOT_FOUND');
  });

  it('turns a missing linked record (P2003) into 400', () => {
    const { status, body } = run(prismaError('P2003'));
    expect(status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_FAILED');
  });

  it('logs anything unexpected and answers 500 without leaking details', () => {
    const { status, body, req } = run(
      new Error('secret connection string in here'),
    );
    expect(status).toBe(500);
    expect(body).toEqual({
      error: { code: 'INTERNAL', message: 'Something went wrong' },
    });
    expect(JSON.stringify(body)).not.toContain('secret');
    expect(req.log.error).toHaveBeenCalledOnce(); // the details go to the log, not to the user
  });
});
