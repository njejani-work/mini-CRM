import type { Response } from 'express';
import { config } from '../config.js';
import { prisma } from '../db.js';
import { hashToken, newToken } from './tokens.js';

export const SESSION_COOKIE = 'sid';
const SESSION_DAYS = 7;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;

// Creates the database row and sets the cookie. Returns the CSRF token for the client.
export async function startSession(res: Response, userId: string) {
  const token = newToken();
  const csrfToken = newToken();
  await prisma.session.create({
    data: {
      id: hashToken(token),
      userId,
      csrfToken,
      expiresAt: new Date(Date.now() + SESSION_MS),
    },
  });
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true, // JavaScript in the page can't read it, so XSS can't steal it
    secure: config.NODE_ENV === 'production', // HTTPS only in production
    sameSite: 'lax', // not sent on cross-site POSTs
    path: '/',
    maxAge: SESSION_MS,
  });
  return csrfToken;
}

export async function endSession(res: Response, token: string | undefined) {
  if (token) {
    await prisma.session.deleteMany({ where: { id: hashToken(token) } });
  }
  res.clearCookie(SESSION_COOKIE, { path: '/' });
}

// Finds a live session and its user, or null
export async function findSession(token: string) {
  const session = await prisma.session.findUnique({
    where: { id: hashToken(token) },
    include: {
      user: {
        select: {
          id: true,
          organizationId: true,
          role: true,
          deactivatedAt: true,
        },
      },
    },
  });
  if (!session) return null;
  // Expired, or the user was removed from the workspace: the session is no longer valid
  if (session.expiresAt <= new Date() || session.user.deactivatedAt) {
    await prisma.session.delete({ where: { id: session.id } });
    return null;
  }
  return session;
}

// Logs a user out everywhere: after a password reset or when they're removed
export async function endAllSessions(userId: string) {
  await prisma.session.deleteMany({ where: { userId } });
}
