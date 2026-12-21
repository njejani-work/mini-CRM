import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError } from '@/lib/api';

// Shows the API's validation messages next to the matching fields,
// and anything else as one message at the top of the form
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
) {
  if (error instanceof ApiError && error.details.length > 0) {
    for (const detail of error.details) {
      setError(detail.path as Path<T>, { message: detail.message });
    }
    return;
  }
  const message = error instanceof ApiError ? error.message : 'Something went wrong';
  setError('root' as Path<T>, { message });
}