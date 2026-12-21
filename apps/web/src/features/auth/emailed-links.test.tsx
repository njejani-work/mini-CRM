import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/test/render';
import { meHandler, owner, page, server } from '@/test/server';

const TOKEN = 'a'.repeat(43);

describe('Reset password page', () => {
  it('needs a token in the link', async () => {
    renderApp('/reset-password');
    expect(
      await screen.findByText('This link is incomplete'),
    ).toBeInTheDocument();
  });

  it('checks both boxes match, sends the token, then goes to sign in', async () => {
    let sent: unknown;
    server.use(
      meHandler(null),
      http.post('/api/auth/reset-password', async ({ request }) => {
        sent = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user, router } = renderApp(`/reset-password?token=${TOKEN}`);

    await user.type(
      await screen.findByLabelText('New password'),
      'a-long-enough-pass',
    );
    await user.type(
      screen.getByLabelText('Repeat the new password'),
      'a-different-pass',
    );
    await user.click(screen.getByRole('button', { name: 'Set new password' }));
    expect(
      await screen.findByText('The passwords do not match'),
    ).toBeInTheDocument();
    expect(sent).toBeUndefined();

    await user.clear(screen.getByLabelText('Repeat the new password'));
    await user.type(
      screen.getByLabelText('Repeat the new password'),
      'a-long-enough-pass',
    );
    await user.click(screen.getByRole('button', { name: 'Set new password' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(sent).toEqual({ token: TOKEN, password: 'a-long-enough-pass' });
  });

  it('explains an expired link', async () => {
    server.use(
      http.post('/api/auth/reset-password', () =>
        HttpResponse.json(
          {
            error: {
              code: 'INVALID_TOKEN',
              message: 'This link is invalid or has expired',
            },
          },
          { status: 400 },
        ),
      ),
    );
    const { user } = renderApp(`/reset-password?token=${TOKEN}`);
    await user.type(
      await screen.findByLabelText('New password'),
      'a-long-enough-pass',
    );
    await user.type(
      screen.getByLabelText('Repeat the new password'),
      'a-long-enough-pass',
    );
    await user.click(screen.getByRole('button', { name: 'Set new password' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This link is invalid or has expired',
    );
  });
});

describe('Accept invitation page', () => {
  it('creates the account, signs in and opens the dashboard', async () => {
    let sent: unknown;
    server.use(
      meHandler(null),
      http.post('/api/auth/accept-invite', async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(
          {
            user: { ...owner, name: 'New Person', role: 'member' },
            csrfToken: 'csrf',
          },
          { status: 201 },
        );
      }),
      http.get('/api/dashboard', () =>
        HttpResponse.json({
          pipeline: [],
          openPipelinePaise: 0,
          wonThisMonth: { count: 0, valuePaise: 0 },
          overdueTasks: 0,
        }),
      ),
      http.get('/api/tasks', () => HttpResponse.json(page([]))),
    );
    const { user } = renderApp(`/accept-invite?token=${TOKEN}`);

    await user.type(await screen.findByLabelText('Your name'), 'New Person');
    await user.type(screen.getByLabelText('Password'), 'short');
    await user.click(screen.getByRole('button', { name: 'Accept invitation' }));
    expect(
      await screen.findByText('Use at least 10 characters'),
    ).toBeInTheDocument();

    await user.clear(screen.getByLabelText('Password'));
    await user.type(screen.getByLabelText('Password'), 'another-long-pass');
    await user.click(screen.getByRole('button', { name: 'Accept invitation' }));

    expect(
      await screen.findByRole('heading', { name: 'Welcome, New Person' }),
    ).toBeInTheDocument();
    // Let the dashboard finish loading, so no request is still running when the test ends
    expect(await screen.findByText('Nothing due today.')).toBeInTheDocument();
    expect(sent).toEqual({
      token: TOKEN,
      name: 'New Person',
      password: 'another-long-pass',
    });
  });
});

describe('Signed-out visitors', () => {
  it('are sent to sign in, and brought back to the page they wanted', async () => {
    server.use(meHandler(null));
    const { router } = renderApp('/deals');
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(router.state.location.search).toBe('?next=%2Fdeals');
  });
});
