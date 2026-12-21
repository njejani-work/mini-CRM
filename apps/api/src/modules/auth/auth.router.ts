import { Router } from 'express';
import {
  endSession,
  SESSION_COOKIE,
  startSession,
} from '../../lib/sessions.js';
import {
  forgotPasswordLimiter,
  loginLimiter,
  signupLimiter,
  tokenLimiter,
} from '../../middleware/rate-limit.js';
import { requireAuth } from '../../middleware/require-auth.js';
import {
  AcceptInviteBody,
  ForgotPasswordBody,
  LoginBody,
  ResetPasswordBody,
  SignupBody,
} from './auth.schema.js';
import {
  acceptInvite,
  getMe,
  login,
  requestPasswordReset,
  resetPassword,
  signup,
} from './auth.service.js';

export const authRouter = Router();

authRouter.post('/signup', signupLimiter, async (req, res) => {
  const body = SignupBody.parse(req.body);
  const user = await signup(body);
  const csrfToken = await startSession(res, user.id);
  res.status(201).json({ user, csrfToken });
});

authRouter.post('/login', loginLimiter, async (req, res) => {
  const body = LoginBody.parse(req.body);
  const userId = await login(body);
  const csrfToken = await startSession(res, userId);
  res.json({ user: await getMe(userId), csrfToken });
});

authRouter.post('/logout', async (req, res) => {
  await endSession(res, req.cookies[SESSION_COOKIE]);
  res.status(204).end();
});

authRouter.get('/me', requireAuth, async (req, res) => {
  res.json({ user: await getMe(req.userId), csrfToken: req.csrfToken });
});

authRouter.post('/accept-invite', tokenLimiter, async (req, res) => {
  const body = AcceptInviteBody.parse(req.body);
  const userId = await acceptInvite(body);
  const csrfToken = await startSession(res, userId);
  res.status(201).json({ user: await getMe(userId), csrfToken });
});

authRouter.post('/forgot-password', forgotPasswordLimiter, async (req, res) => {
  const body = ForgotPasswordBody.parse(req.body);
  await requestPasswordReset(body);
  res.status(204).end(); // same answer whether or not the email exists
});

authRouter.post('/reset-password', tokenLimiter, async (req, res) => {
  const body = ResetPasswordBody.parse(req.body);
  await resetPassword(body);
  res.status(204).end();
});
