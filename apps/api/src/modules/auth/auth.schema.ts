import { z } from 'zod';

// A short list for now; it can be replaced by a breached-password check later
const COMMON = new Set([
  'password123',
  'password1234',
  '1234567890',
  'qwertyuiop',
  'iloveyou12',
]);

export const Password = z
  .string()
  .min(10, 'Use at least 10 characters')
  .max(128)
  .refine((p) => !COMMON.has(p.toLowerCase()), 'This password is too common');

// Trim and lower-case first, then check the format, so ' Navin@X.com ' is accepted
export const Email = z.string().trim().toLowerCase().pipe(z.email());

const Token = z.string().min(20).max(100);
const Name = z.string().trim().min(1).max(100);

export const SignupBody = z.object({
  organizationName: z.string().trim().min(1).max(100),
  name: Name,
  email: Email,
  password: Password,
});
export type SignupBody = z.infer<typeof SignupBody>;

export const LoginBody = z.object({
  email: Email,
  password: z.string().min(1).max(128),
});
export type LoginBody = z.infer<typeof LoginBody>;

export const AcceptInviteBody = z.object({
  token: Token,
  name: Name,
  password: Password,
});
export type AcceptInviteBody = z.infer<typeof AcceptInviteBody>;

export const ForgotPasswordBody = z.object({ email: Email });
export type ForgotPasswordBody = z.infer<typeof ForgotPasswordBody>;

export const ResetPasswordBody = z.object({
  token: Token,
  password: Password,
});
export type ResetPasswordBody = z.infer<typeof ResetPasswordBody>;
