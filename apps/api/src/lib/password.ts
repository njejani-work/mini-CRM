import { hash, verify } from '@node-rs/argon2';

// argon2id with the library defaults (19 MiB memory, 2 passes): OWASP's recommended minimum
export function hashPassword(password: string) {
  return hash(password);
}

export function verifyPassword(passwordHash: string, password: string) {
  return verify(passwordHash, password);
}

// A real hash of a random string. Login checks against it when the email is unknown,
// so "no such user" takes as long as "wrong password" and can't be told apart by timing.

const DUMMY_HASH =
  '$argon2id$v=19$m=19456,t=2,p=1$5DI5gPYg2un+1WzSLXNqDg$51dOQtN9I9ojHd9Lbuh4IXQLTZHb4rCudut3/C9qrKI';

export async function verifyAgainstDummy(password: string) {
  await verify(DUMMY_HASH, password);
  return false;
}
