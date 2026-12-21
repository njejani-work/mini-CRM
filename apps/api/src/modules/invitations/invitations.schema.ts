import { z } from 'zod';
import { Email } from '../auth/auth.schema.js';

export const CreateInvitationBody = z.object({
  email: Email,
  // Nobody is invited as owner: a workspace has exactly one
  role: z.enum(['admin', 'member']).default('member'),
});
export type CreateInvitationBody = z.infer<typeof CreateInvitationBody>;

export const InvitationIdParams = z.object({ id: z.uuid() });
