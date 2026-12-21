import { config } from '../../config.js';
import { prisma } from '../../db.js';
import { writeAudit } from '../../lib/audit.js';
import { emailSender } from '../../lib/email.js';
import { HttpError } from '../../lib/http-error.js';
import {
  hashPassword,
  verifyAgainstDummy,
  verifyPassword,
} from '../../lib/password.js';
import { endAllSessions } from '../../lib/sessions.js';
import { hashToken, newToken } from '../../lib/tokens.js';
import type {
  AcceptInviteBody,
  ForgotPasswordBody,
  LoginBody,
  ResetPasswordBody,
  SignupBody,
} from './auth.schema.js';

const RESET_MINUTES = 60;

const publicUser = {
  id: true,
  name: true,
  email: true,
  role: true,
  organization: { select: { id: true, name: true } },
} as const;

const invalidToken = () =>
  new HttpError(400, 'INVALID_TOKEN', 'This link is invalid or has expired');

export async function signup(body: SignupBody) {
  const passwordHash = await hashPassword(body.password);

  // Both rows or neither: never an organization without an owner
  const user = await prisma.$transaction(async (tx) => {
    const org = await tx.organization.create({
      data: { name: body.organizationName },
    });
    return tx.user.create({
      data: {
        organizationId: org.id,
        name: body.name,
        email: body.email,
        passwordHash,
        role: 'owner',
      },
      select: publicUser,
    });
  });
  return user;
}

export async function login(body: LoginBody) {
  const user = await prisma.user.findUnique({ where: { email: body.email } });

  const ok = user
    ? await verifyPassword(user.passwordHash, body.password)
    : await verifyAgainstDummy(body.password);

  // One message for wrong email, wrong password and removed users,
  // so attackers can't find out which emails exist
  if (!user || !ok || user.deactivatedAt) {
    throw new HttpError(
      401,
      'INVALID_CREDENTIALS',
      'Email or password is wrong',
    );
  }
  return user.id;
}

export function getMe(userId: string) {
  return prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: publicUser,
  });
}

// The invited person sets their name and password; the token proves they received the email
export async function acceptInvite(body: AcceptInviteBody) {
  const invitation = await prisma.invitation.findUnique({
    where: { tokenHash: hashToken(body.token) },
  });
  if (
    !invitation ||
    invitation.acceptedAt ||
    invitation.expiresAt <= new Date()
  ) {
    throw invalidToken();
  }
  const passwordHash = await hashPassword(body.password);

  return prisma.$transaction(async (tx) => {
    // Conditional update: if two requests race with the same token, only one matches
    const claimed = await tx.invitation.updateMany({
      where: { id: invitation.id, acceptedAt: null },
      data: { acceptedAt: new Date() },
    });
    if (claimed.count === 0) throw invalidToken();

    const user = await tx.user.create({
      data: {
        organizationId: invitation.organizationId,
        name: body.name,
        email: invitation.email,
        passwordHash,
        role: invitation.role,
      },
      select: { id: true },
    });
    await writeAudit(tx, {
      orgId: invitation.organizationId,
      actorId: user.id,
      action: 'create',
      entity: 'user',
      entityId: user.id,
      changes: {
        via: 'invitation',
        invitationId: invitation.id,
        role: invitation.role,
      },
    });
    return user.id;
  });
}

// Always succeeds from the caller's point of view, so it can't be used to test which emails exist
export async function requestPasswordReset(body: ForgotPasswordBody) {
  const user = await prisma.user.findUnique({ where: { email: body.email } });
  if (!user || user.deactivatedAt) return;

  const token = newToken();
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + RESET_MINUTES * 60 * 1000),
    },
  });
  await emailSender.send(
    user.email,
    'Reset your Mini CRM password',
    `Someone asked to reset your password. If it was you, open this link within ${RESET_MINUTES} minutes:\n` +
      `${config.WEB_ORIGIN}/reset-password?token=${token}\n\nIf it wasn't you, ignore this email.`,
  );
}

export async function resetPassword(body: ResetPasswordBody) {
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(body.token) },
  });
  if (!record || record.usedAt || record.expiresAt <= new Date())
    throw invalidToken();

  const passwordHash = await hashPassword(body.password);
  await prisma.$transaction(async (tx) => {
    const claimed = await tx.passwordResetToken.updateMany({
      where: { id: record.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (claimed.count === 0) throw invalidToken();
    await tx.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    });
  });
  // A reset means the old password may be known to someone else: log out every device
  await endAllSessions(record.userId);
}
