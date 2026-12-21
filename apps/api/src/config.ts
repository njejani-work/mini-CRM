import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().default(4000),
  DATABASE_URL: z.string().url(),
  // The React app's address: CORS allows only this origin, and emails link to it
  WEB_ORIGIN: z.string().url().default('http://localhost:5173'),
});

export const config = EnvSchema.parse(process.env);
