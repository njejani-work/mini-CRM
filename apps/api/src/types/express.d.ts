import 'express-serve-static-core';
import type { UserRole } from '../generated/prisma/client.js';

declare module 'express-serve-static-core' {
  interface Request {
    orgId: string;
    userId: string;
    role: UserRole;
    csrfToken: string;
  }
}
