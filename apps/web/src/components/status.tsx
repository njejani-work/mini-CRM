import type { ReactNode } from 'react';
import { ApiError } from '@/lib/api';

// One look for "loading", "failed" and "nothing here yet", used by every list

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <p role="status" className="py-6 text-center text-sm text-muted-foreground">
      {label}
    </p>
  );
}

export function ErrorMessage({ error }: { error: unknown }) {
  const message =
    error instanceof ApiError && error.status === 404
      ? 'This item no longer exists.'
      : error instanceof ApiError
        ? error.message
        : 'Something went wrong.';
  return (
    <p
      role="alert"
      className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
    >
      {message}
    </p>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-md border border-dashed py-8 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}
