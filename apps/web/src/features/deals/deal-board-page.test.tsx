import { screen, waitFor, within } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import type { Deal, DealStage } from '@/lib/types';
import { deal } from '@/test/factories';
import { renderApp } from '@/test/render';
import { page, server } from '@/test/server';

// The board asks for each stage separately; this fake keeps deals in memory and answers per stage
function boardApi(deals: Deal[], moveResult: 'ok' | 'fail' = 'ok') {
  const moves: { id: string; stage: DealStage }[] = [];
  let refetchesHang = false;
  server.use(
    http.get('/api/deals', async ({ request }) => {
      // After a refused move, reloads never answer: only the rollback can put the card back
      if (refetchesHang) await delay('infinite');
      const stage = new URL(request.url).searchParams.get('stage');
      return HttpResponse.json(page(deals.filter((d) => d.stage === stage)));
    }),
    http.patch('/api/deals/:id/stage', async ({ params, request }) => {
      const { stage } = (await request.json()) as { stage: DealStage };
      moves.push({ id: String(params.id), stage });
      await delay(300); // slow enough to see the optimistic move before the answer
      if (moveResult === 'fail') {
        refetchesHang = true;
        return HttpResponse.json(
          { error: { code: 'FORBIDDEN', message: 'Not allowed' } },
          { status: 403 },
        );
      }
      const moved = deals.find((d) => d.id === params.id)!;
      moved.stage = stage;
      return HttpResponse.json(moved);
    }),
  );
  return moves;
}

const column = (name: string) => screen.getByRole('region', { name });

describe('Deal board', () => {
  it('shows a column per stage with its count and total in rupees', async () => {
    boardApi([
      deal('Cold storage sensors', 'lead', { valuePaise: 8_500_000 }),
      deal('ERP integration', 'lead', { valuePaise: 21_00_000_00 }),
      deal('Safety audit', 'won'),
    ]);
    renderApp('/deals');

    const lead = await screen.findByRole('region', { name: 'Lead' });
    expect(
      await within(lead).findByText('Cold storage sensors'),
    ).toBeInTheDocument();
    expect(within(lead).getByText('₹21,85,000')).toBeInTheDocument(); // ₹85,000 + ₹21,00,000
    expect(within(lead).getByText('2')).toBeInTheDocument();
    expect(within(column('Won')).getByText('Safety audit')).toBeInTheDocument();
    expect(within(column('Lost')).getByText('No deals')).toBeInTheDocument();
  });

  it('moves a card at once and keeps it there when the API agrees', async () => {
    const d = deal('Warehouse barcodes', 'lead');
    const moves = boardApi([d]);
    const { user } = renderApp('/deals');
    await within(
      await screen.findByRole('region', { name: 'Lead' }),
    ).findByText('Warehouse barcodes');

    await user.selectOptions(
      screen.getByLabelText('Stage of Warehouse barcodes'),
      'proposal',
    );

    // Optimistic: it is in Proposal before the API has answered.
    // findBy waits a moment: the move is applied after a tick, not instantly
    expect(
      await within(column('Proposal')).findByText('Warehouse barcodes'),
    ).toBeInTheDocument();
    expect(
      within(column('Lead')).queryByText('Warehouse barcodes'),
    ).not.toBeInTheDocument();
    await waitFor(() =>
      expect(moves).toEqual([{ id: d.id, stage: 'proposal' }]),
    );
    expect(
      within(column('Proposal')).getByText('Warehouse barcodes'),
    ).toBeInTheDocument();
  });

  it('puts the card back and says why when the API refuses', async () => {
    boardApi([deal('Packaging line', 'qualified')], 'fail');
    const { user } = renderApp('/deals');
    await within(
      await screen.findByRole('region', { name: 'Qualified' }),
    ).findByText('Packaging line');

    await user.selectOptions(
      screen.getByLabelText('Stage of Packaging line'),
      'won',
    );
    expect(
      await within(column('Won')).findByText('Packaging line'),
    ).toBeInTheDocument();

    expect(await screen.findByText('Not allowed')).toBeInTheDocument(); // the toast
    await waitFor(() =>
      expect(
        within(column('Qualified')).getByText('Packaging line'),
      ).toBeInTheDocument(),
    );
    expect(
      within(column('Won')).queryByText('Packaging line'),
    ).not.toBeInTheDocument();
  });

  // Found by the end-to-end test: two quick moves were sent at the same time, so the server
  // could apply them in the wrong order and record the second move as "Lead → Won"
  it('sends quick successive moves one at a time, in order', async () => {
    const d = deal('Cold storage sensors', 'lead');
    const deals = [d];
    let inFlight = 0;
    let mostAtOnce = 0;
    const applied: string[] = [];
    server.use(
      http.get('/api/deals', ({ request }) => {
        const stage = new URL(request.url).searchParams.get('stage');
        return HttpResponse.json(page(deals.filter((x) => x.stage === stage)));
      }),
      http.patch('/api/deals/:id/stage', async ({ request }) => {
        const { stage } = (await request.json()) as { stage: DealStage };
        inFlight++;
        mostAtOnce = Math.max(mostAtOnce, inFlight);
        await delay(200);
        applied.push(`${d.stage} → ${stage}`); // what the server would write to the audit log
        d.stage = stage;
        inFlight--;
        return HttpResponse.json(d);
      }),
    );
    const { user } = renderApp('/deals');
    await within(
      await screen.findByRole('region', { name: 'Lead' }),
    ).findByText('Cold storage sensors');

    await user.selectOptions(
      screen.getByLabelText('Stage of Cold storage sensors'),
      'qualified',
    );
    await within(column('Qualified')).findByText('Cold storage sensors');
    await user.selectOptions(
      screen.getByLabelText('Stage of Cold storage sensors'),
      'won',
    );

    await waitFor(() => expect(applied).toHaveLength(2));
    expect(mostAtOnce).toBe(1);
    expect(applied).toEqual(['lead → qualified', 'qualified → won']);
    await waitFor(() =>
      expect(
        within(column('Won')).getByText('Cold storage sensors'),
      ).toBeInTheDocument(),
    );
  });
});
