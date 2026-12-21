import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import type { Activity, Contact } from '@/lib/types';
import { renderApp } from '@/test/render';
import { owner, page, server } from '@/test/server';

const contact: Contact = {
  id: '11111111-1111-4111-8111-111111111111',
  firstName: 'Meena',
  lastName: 'Rao',
  email: null,
  phone: '+919876543210',
  companyId: null,
  ownerId: null,
  company: null,
  createdAt: '2026-12-01T00:00:00.000Z',
};

describe('Activity timeline on a contact', () => {
  it('shows past activity and logs a new call linked to the contact', async () => {
    const activities: Activity[] = [
      {
        id: crypto.randomUUID(),
        type: 'meeting',
        body: 'Met at the Pune office',
        occurredAt: '2026-12-10T05:30:00.000Z', // 11:00 India time
        contactId: contact.id,
        dealId: null,
        author: { id: owner.id, name: owner.name },
      },
    ];
    let posted: unknown;
    server.use(
      http.get(`/api/contacts/${contact.id}`, () => HttpResponse.json(contact)),
      http.get(`/api/contacts/${contact.id}/activities`, () =>
        HttpResponse.json(page(activities)),
      ),
      http.post('/api/activities', async ({ request }) => {
        posted = await request.json();
        const created = {
          ...(posted as Activity),
          id: crypto.randomUUID(),
          occurredAt: new Date().toISOString(),
          dealId: null,
          author: { id: owner.id, name: owner.name },
        };
        activities.unshift(created);
        return HttpResponse.json(created, { status: 201 });
      }),
      http.get('/api/deals', () => HttpResponse.json(page([]))),
      http.get('/api/tasks', () => HttpResponse.json(page([]))),
    );
    const { user } = renderApp(`/contacts/${contact.id}`);

    expect(
      await screen.findByText('Met at the Pune office'),
    ).toBeInTheDocument();
    expect(screen.getByText('10 Dec 2026, 11:00 am')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Log activity' }));
    expect(await screen.findByText('Write what happened')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Type'), 'call');
    await user.type(
      screen.getByLabelText('What happened'),
      'Asked for a quote',
    );
    await user.click(screen.getByRole('button', { name: 'Log activity' }));

    expect(await screen.findByText('Asked for a quote')).toBeInTheDocument();
    expect(posted).toEqual({
      type: 'call',
      body: 'Asked for a quote',
      contactId: contact.id,
    });
    await waitFor(() =>
      expect(screen.getByLabelText('What happened')).toHaveValue(''),
    ); // form cleared
  });
});
