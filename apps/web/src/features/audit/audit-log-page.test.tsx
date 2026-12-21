import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import type { AuditEntry } from '@/lib/types';
import { renderApp } from '@/test/render';
import { meHandler, owner, page, server } from '@/test/server';

const DEAL_ID = '22222222-2222-4222-8222-222222222222';

const entries: AuditEntry[] = [
  {
    id: crypto.randomUUID(),
    action: 'update',
    entity: 'deal',
    entityId: DEAL_ID,
    changes: { stage: { from: 'lead', to: 'proposal' } },
    createdAt: '2026-12-21T06:30:00.000Z', // 12:00 India time
    actor: { id: owner.id, name: owner.name },
  },
  {
    id: crypto.randomUUID(),
    action: 'delete',
    entity: 'company',
    entityId: crypto.randomUUID(),
    changes: null,
    createdAt: '2026-12-20T06:30:00.000Z',
    actor: null,
  },
];

describe('Audit log', () => {
  it('shows who changed what, links to items that still exist, and filters by type', async () => {
    const queries: URLSearchParams[] = [];
    server.use(
      http.get('/api/audit-logs', ({ request }) => {
        const params = new URL(request.url).searchParams;
        queries.push(params);
        const entity = params.get('entity');
        return HttpResponse.json(
          page(entity ? entries.filter((e) => e.entity === entity) : entries),
        );
      }),
    );
    const { user } = renderApp('/audit');

    const stageRow = (
      await screen.findByText('stage: Lead → Proposal')
    ).closest('tr')!;
    expect(
      within(stageRow).getByText('21 Dec 2026, 12:00 pm'),
    ).toBeInTheDocument();
    expect(
      within(stageRow).getByRole('link', { name: 'Deal' }),
    ).toHaveAttribute('href', `/deals/${DEAL_ID}`);

    const deletedRow = screen.getByText('Removed member').closest('tr')!;
    expect(within(deletedRow).getByText('Deleted')).toBeInTheDocument();
    expect(within(deletedRow).queryByRole('link')).not.toBeInTheDocument(); // a deleted company has no page

    await user.selectOptions(screen.getByLabelText('Show changes to'), 'deal');
    await waitFor(() =>
      expect(screen.queryByText('Removed member')).not.toBeInTheDocument(),
    );
    expect(queries.at(-1)?.get('entity')).toBe('deal');
  });

  it('is not offered to members', async () => {
    server.use(meHandler({ ...owner, role: 'member' }));
    renderApp('/audit');
    expect(
      await screen.findByText('Only owners and admins can see the audit log.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Audit log' }),
    ).not.toBeInTheDocument();
  });
});
