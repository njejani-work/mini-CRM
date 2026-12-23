import { z } from 'zod';

// Zod can speed up validation by generating code with `new Function`. To find out whether that is
// allowed, it tries it once. Our Content Security Policy forbids it (script-src without
// 'unsafe-eval', which keeps injected strings from running as code), so the browser reports a
// violation even though Zod quietly falls back. jitless skips the attempt: no report, same results.
// Must run before any schema is created, which is why main.tsx imports this file first.
z.config({ jitless: true });
