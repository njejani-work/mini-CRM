import { ApiError } from '@/lib/api';

// A cut-off link sends a token the API rejects as malformed (a field error on "token").
// There is no token box on the page to show that under, so turn it into one clear message.
export function tokenErrorToMessage(error: unknown) {
  if (
    error instanceof ApiError &&
    error.details.some((d) => d.path === 'token')
  ) {
    return new ApiError(
      400,
      'INVALID_TOKEN',
      'This link is invalid or has expired',
    );
  }
  return error;
}
