import { createHash, randomBytes } from 'node:crypto';

// 32 random bytes = 256 bits: impossible to guess. base64url is safe in cookies and URLs.
export function newToken() {
  return randomBytes(32).toString('base64url');
}

// Store only the hash. Someone who reads the database still can't use the token.
export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}
