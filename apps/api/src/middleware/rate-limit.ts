import type { Request } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { HttpError } from '../lib/http-error.js';

// Key = IP + the email being tried, so one attacker can't lock out everyone behind the same
// office IP, and one email can't be guessed at from one IP without limit.
// ipKeyGenerator groups IPv6 addresses by network, so rotating addresses doesn't escape the limit.
const ipAndEmail = (req: Request) => {
  const email =
    typeof req.body?.email === 'string'
      ? req.body.email.trim().toLowerCase()
      : '';
  return `${ipKeyGenerator(req.ip ?? '')}|${email}`;
};

const limiter = (limit: number, windowMinutes: number) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    keyGenerator: ipAndEmail,
    standardHeaders: 'draft-8', // RateLimit headers tell clients when to retry
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(
        new HttpError(
          429,
          'RATE_LIMITED',
          'Too many attempts. Wait a few minutes and try again.',
        ),
      );
    },
  });

// Counts are kept in this process's memory. With several API copies, move them to Redis
// (a shared store), or each copy allows the full limit.
export const loginLimiter = limiter(10, 15); // 10 tries per email per IP per 15 min
export const signupLimiter = limiter(5, 60);
export const forgotPasswordLimiter = limiter(5, 60);
// Accepting an invite or resetting a password: tokens can't be guessed, but each attempt
// costs a password hash, so cap them per IP to stop CPU abuse
export const tokenLimiter = limiter(20, 15);
