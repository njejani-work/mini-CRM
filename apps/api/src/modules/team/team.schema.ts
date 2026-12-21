import { z } from 'zod';

export const MemberIdParams = z.object({ id: z.uuid() });

export const ChangeRoleBody = z.object({
  // Ownership transfer is a separate, deliberate feature; not done by a role change
  role: z.enum(['admin', 'member']),
});
export type ChangeRoleBody = z.infer<typeof ChangeRoleBody>;
