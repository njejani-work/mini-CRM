import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/test/render';
import { page, server } from '@/test/server';
import type { Company } from '@/lib/types';

const company = (name: string, extra: Partial<Company> = {}): Company => ({
  id: crypto.randomUUID(),
  name,
  website: null,
  industry: null,
  gstin: null,
  city: null,
  state: null,
  createdAt: '2026-12-01T00:00:00.000Z',
  ...extra,
});

describe('Companies page', () => {
  it('lists companies and searches by name', async () => {
    const seen: string[] = [];
    server.use(
      http.get('/api/companies', ({ request }) => {
        const q = new URL(request.url).searchParams.get('q');
        seen.push(q ?? '');
        return HttpResponse.json(
          q
            ? page([])
            : page([
                company('Petr Industries', {
                  city: 'Pune',
                  state: 'Maharashtra',
                }),
              ]),
        );
      }),
    );
    const { user } = renderApp('/companies');

    expect(
      await screen.findByRole('link', { name: 'Petr Industries' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Pune, Maharashtra')).toBeInTheDocument();

    await user.type(
      screen.getByRole('searchbox', { name: 'Search companies' }),
      'zz',
    );
    expect(
      await screen.findByText('No companies match “zz”.'),
    ).toBeInTheDocument();
    expect(seen).toContain('zz'); // one request after typing stopped, not one per key
    expect(seen).not.toContain('z');
  });

  it('adds a company, sending the CSRF token and leaving out blank fields', async () => {
    let sent: { body: unknown; csrf: string | null } | undefined;
    const created = company('Kaveri Textiles');
    server.use(
      http.get('/api/companies', () => HttpResponse.json(page([]))),
      http.post('/api/companies', async ({ request }) => {
        sent = {
          body: await request.json(),
          csrf: request.headers.get('x-csrf-token'),
        };
        return HttpResponse.json(created, { status: 201 });
      }),
      http.get(`/api/companies/${created.id}`, () =>
        HttpResponse.json(created),
      ),
      http.get('/api/contacts', () => HttpResponse.json(page([]))),
      http.get('/api/deals', () => HttpResponse.json(page([]))),
    );
    const { user, router } = renderApp('/companies');

    await user.click(
      await screen.findByRole('button', { name: 'New company' }),
    );
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Name'), 'Kaveri Textiles');
    await user.click(
      within(dialog).getByRole('button', { name: 'Add company' }),
    );

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/companies/${created.id}`),
    );
    expect(sent).toEqual({
      body: { name: 'Kaveri Textiles' },
      csrf: 'test-csrf-token',
    });
  });

  it('checks the GSTIN before sending and shows server errors under the field', async () => {
    let posts = 0;
    server.use(
      http.get('/api/companies', () => HttpResponse.json(page([]))),
      http.post('/api/companies', () => {
        posts++;
        return HttpResponse.json(
          {
            error: {
              code: 'VALIDATION_FAILED',
              message: 'Invalid request',
              details: [
                { path: 'name', message: 'A company with this name exists' },
              ],
            },
          },
          { status: 400 },
        );
      }),
    );
    const { user } = renderApp('/companies');
    await user.click(
      await screen.findByRole('button', { name: 'New company' }),
    );
    const dialog = await screen.findByRole('dialog');

    await user.type(within(dialog).getByLabelText('Name'), 'Petr Industries');
    await user.type(within(dialog).getByLabelText('GSTIN'), 'NOT-A-GSTIN');
    await user.click(
      within(dialog).getByRole('button', { name: 'Add company' }),
    );
    expect(
      await within(dialog).findByText('Invalid GSTIN'),
    ).toBeInTheDocument();
    expect(posts).toBe(0); // never reached the API

    await user.clear(within(dialog).getByLabelText('GSTIN'));
    await user.click(
      within(dialog).getByRole('button', { name: 'Add company' }),
    );
    expect(
      await within(dialog).findByText('A company with this name exists'),
    ).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Name')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });
});
