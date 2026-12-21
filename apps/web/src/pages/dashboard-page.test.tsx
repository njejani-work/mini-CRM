import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import type { Dashboard } from '@/lib/types';
import { renderApp } from '@/test/render';
import { page, server } from '@/test/server';

describe('Dashboard', () => {
  it('shows the headline numbers in rupees and the pipeline by stage', async () => {
    const dashboard: Dashboard = {
      pipeline: [
        { stage: 'lead', count: 1, valuePaise: 8_500_000 },
        { stage: 'qualified', count: 2, valuePaise: 154_000_000 },
        { stage: 'proposal', count: 0, valuePaise: 0 },
      ],
      openPipelinePaise: 8_500_000 + 154_000_000,
      wonThisMonth: { count: 1, valuePaise: 21_00_000_00 },
      overdueTasks: 2,
    };
    server.use(
      http.get('/api/dashboard', () => HttpResponse.json(dashboard)),
      http.get('/api/tasks', () => HttpResponse.json(page([]))),
    );
    renderApp('/');

    expect(await screen.findByText('₹16,25,000')).toBeInTheDocument(); // open pipeline
    expect(screen.getByText('₹21,00,000')).toBeInTheDocument();
    expect(screen.getByText('1 deal')).toBeInTheDocument();
    expect(screen.getByText('2')).toHaveClass('text-destructive'); // overdue tasks stand out

    const chart = screen.getByRole('list', { name: 'Open pipeline by stage' });
    const rows = within(chart).getAllByRole('listitem');
    expect(rows.map((r) => r.textContent)).toEqual([
      'Lead₹85,000 · 1 deal',
      'Qualified₹15,40,000 · 2 deals',
      'Proposal₹0 · 0 deals',
    ]);
    expect(screen.getByText('Nothing due today.')).toBeInTheDocument();
  });
});
