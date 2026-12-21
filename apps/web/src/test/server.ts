import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import type { User } from '@/features/auth/use-auth';

// A fake API for component tests: each test describes only the endpoints it needs.
// Nothing leaves the machine and no database is involved.

export const owner: User = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Navin Kulkarni',
  email: 'navin@sahyadri.example',
  role: 'owner',
  organization: {
    id: '00000000-0000-4000-8000-0000000000aa',
    name: 'Sahyadri Sales',
  },
};

// Signed in as `user` (or nobody when null)
export const meHandler = (user: User | null = owner) =>
  http.get('/api/auth/me', () =>
    user
      ? HttpResponse.json({ user, csrfToken: 'test-csrf-token' })
      : HttpResponse.json(
          { error: { code: 'UNAUTHENTICATED', message: 'Sign in first' } },
          { status: 401 },
        ),
  );

export const page = <T>(
  data: T[],
  extra: { total?: number; pageSize?: number } = {},
) => ({
  data,
  page: 1,
  pageSize: extra.pageSize ?? 20,
  total: extra.total ?? data.length,
});

export const server = setupServer(meHandler());
