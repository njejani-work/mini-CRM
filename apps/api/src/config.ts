import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().default(4000),
  DATABASE_URL: z.string().url(),
  // The React app's address: CORS allows only this origin, and emails link to it
  WEB_ORIGIN: z.string().url().default('http://localhost:5173'),
  // How many proxies sit in front of the API in production (the host's load balancer = 1).
  // Wrong here = every visitor seems to share one IP, and one person's typos lock out everyone.
  TRUST_PROXY: z.coerce.number().int().min(0).default(1),
});

export const config = EnvSchema.parse(process.env);
