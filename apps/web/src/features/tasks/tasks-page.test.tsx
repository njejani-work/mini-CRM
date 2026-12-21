import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import type { Task } from '@/lib/types';
import { task } from '@/test/factories';
import { renderApp } from '@/test/render';
import { owner, page, server } from '@/test/server';

function tasksApi(tasks: Task[]) {
  const queries: URLSearchParams[] = [];
  const calls: string[] = [];
  server.use(
    http.get('/api/tasks', ({ request }) => {
      const params = new URL(request.url).searchParams;
      queries.push(params);
      const status = params.get('status');
      const rows = tasks.filter((t) =>
        status === 'done' ? t.doneAt : status === 'all' ? true : !t.doneAt,
      );
      return HttpResponse.json(page(rows));
    }),
    http.post('/api/tasks/:id/:action', ({ params }) => {
      calls.push(`${params.action} ${params.id}`);
      const t = tasks.find((x) => x.id === params.id)!;
      t.doneAt = params.action === 'complete' ? new Date().toISOString() : null;
      return HttpResponse.json(t);
    }),
  );
  return { queries, calls };
}

describe('Tasks page', () => {
  it('starts with my open tasks and switches status with the tabs', async () => {
    const { queries } = tasksApi([
      task('Send fabric samples'),
      task('Old follow-up', { doneAt: '2026-12-01T00:00:00Z' }),
    ]);
    const { user } = renderApp('/tasks');

    expect(await screen.findByText('Send fabric samples')).toBeInTheDocument();
    expect(screen.queryByText('Old follow-up')).not.toBeInTheDocument();
    expect(queries[0].get('status')).toBe('open');
    expect(queries[0].get('assigneeId')).toBe(owner.id); // "Only mine" is on by default

    await user.click(screen.getByRole('tab', { name: 'Done' }));
    expect(await screen.findByText('Old follow-up')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Done' })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    await user.click(screen.getByLabelText('Only mine'));
    await waitFor(() => expect(queries.at(-1)?.has('assigneeId')).toBe(false));
  });

  it('ticks a task done through the complete endpoint, and unticks it through reopen', async () => {
    const t = task('Call Meena back');
    const { calls } = tasksApi([t]);
    const { user } = renderApp('/tasks');
    await user.click(await screen.findByRole('tab', { name: 'All' }));

    const box = await screen.findByRole('checkbox', {
      name: 'Mark “Call Meena back” as done',
    });
    await user.click(box);
    await waitFor(() =>
      expect(
        screen.getByRole('checkbox', {
          name: 'Mark “Call Meena back” as not done',
        }),
      ).toBeChecked(),
    );

    await user.click(
      screen.getByRole('checkbox', {
        name: 'Mark “Call Meena back” as not done',
      }),
    );
    await waitFor(() =>
      expect(
        screen.getByRole('checkbox', {
          name: 'Mark “Call Meena back” as done',
        }),
      ).not.toBeChecked(),
    );
    expect(calls).toEqual([`complete ${t.id}`, `reopen ${t.id}`]);
  });

  it('marks tasks past their due time as overdue', async () => {
    tasksApi([task('Renew contract', { dueAt: '2020-01-01T04:30:00.000Z' })]);
    renderApp('/tasks');
    expect(await screen.findByText(/Overdue · 1 Jan 2020/)).toBeInTheDocument();
  });
});
