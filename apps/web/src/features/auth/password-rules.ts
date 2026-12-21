import { z } from 'zod';

// Same length rule as the API. The "too common" check stays on the server.
export const NewPassword = z
  .string()
  .min(10, 'Use at least 10 characters')
  .max(128);
