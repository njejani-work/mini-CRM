import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import type { User } from '@/features/auth/use-auth';
import type { Invitation, Member } from '@/lib/types';
import { renderApp } from '@/test/render';
import { meHandler, owner, server } from '@/test/server';

const member = (
  name: string,
  role: Member['role'],
  id: string = crypto.randomUUID(),
): Member => ({
  id,
  name,
  email: `${name.split(' ')[0].toLowerCase()}@sahyadri.example`,
  role,
  createdAt: '2026-11-01T00:00:00.000Z',
});

const members = [
  member('Navin Kulkarni', 'owner', owner.id),
  member('Priya Shah', 'admin'),
  member('Ravi Kumar', 'member'),
];

function teamApi(me: User) {
  const invites: Invitation[] = [];
  const sent: unknown[] = [];
  server.use(
    meHandler(me),
    http.get('/api/team', () => HttpResponse.json({ data: members })),
    http.get('/api/invitations', () => HttpResponse.json({ data: invites })),
    http.post('/api/invitations', async ({ request }) => {
      const body = (await request.json()) as {
        email: string;
        role: 'admin' | 'member';
      };
      sent.push(body);
      invites.push({
        id: crypto.randomUUID(),
        ...body,
        expiresAt: '2026-12-28T00:00:00Z',
        createdAt: '2026-12-21T00:00:00Z',
        invitedBy: { id: me.id, name: me.name },
      });
      return HttpResponse.json(invites.at(-1), { status: 201 });
    }),
  );
  return { sent };
}

describe('Team page', () => {
  it('lets the owner change roles and invite an admin', async () => {
    const { sent } = teamApi(owner);
    const { user } = renderApp('/team');

    expect(await screen.findByLabelText('Role of Priya Shah')).toHaveValue(
      'admin',
    );
    expect(
      screen.queryByLabelText('Role of Navin Kulkarni'),
    ).not.toBeInTheDocument(); // the owner's role is fixed

    await user.type(
      screen.getByLabelText('Email'),
      'new.person@sahyadri.example',
    );
    await user.selectOptions(screen.getByLabelText('Role'), 'admin');
    await user.click(screen.getByRole('button', { name: 'Send invitation' }));

    expect(
      await screen.findByText('new.person@sahyadri.example'),
    ).toBeInTheDocument();
    expect(sent).toEqual([
      { email: 'new.person@sahyadri.example', role: 'admin' },
    ]);
    await waitFor(() => expect(screen.getByLabelText('Email')).toHaveValue(''));
  });

  it('lets an admin invite members only and remove members only', async () => {
    teamApi({ ...owner, id: members[1].id, name: 'Priya Shah', role: 'admin' });
    renderApp('/team');

    await screen.findByText('Ravi Kumar'); // members loaded
    const role = screen.getByLabelText('Role');
    expect(
      within(role)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Member']);
    expect(
      screen.queryByLabelText('Role of Ravi Kumar'),
    ).not.toBeInTheDocument(); // only the owner changes roles

    const rows = screen.getAllByRole('row');
    const rowOf = (name: string) =>
      rows.find((r) => r.textContent?.includes(name))!;
    expect(
      within(rowOf('Ravi Kumar')).getByRole('button', { name: 'Remove' }),
    ).toBeInTheDocument();
    expect(
      within(rowOf('Navin Kulkarni')).queryByRole('button', { name: 'Remove' }),
    ).not.toBeInTheDocument();
  });

  it('shows a member the team but no invitations', async () => {
    teamApi({
      ...owner,
      id: members[2].id,
      name: 'Ravi Kumar',
      role: 'member',
    });
    renderApp('/team');
    expect(await screen.findByText('Priya Shah')).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Invitations' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Remove' }),
    ).not.toBeInTheDocument();
  });
});
