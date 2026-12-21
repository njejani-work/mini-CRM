import { describe, expect, it } from 'vitest';
import { emails, ids, loginAs } from './helpers.js';

describe('tasks', () => {
  it('completing twice keeps the first completion time (idempotent)', async () => {
    const navin = await loginAs(emails.navin);
    const task = await navin
      .post('/api/tasks')
      .send({ title: 'Send quotation', dealId: ids.erp });
    expect(task.status).toBe(201);

    const first = await navin.post(`/api/tasks/${task.body.id}/complete`);
    expect(first.status).toBe(200);
    expect(first.body.doneAt).not.toBeNull();
    const second = await navin.post(`/api/tasks/${task.body.id}/complete`);
    expect(second.body.doneAt).toBe(first.body.doneAt);

    const reopened = await navin.post(`/api/tasks/${task.body.id}/reopen`);
    expect(reopened.body.doneAt).toBeNull();
  });

  it('filters overdue tasks', async () => {
    const navin = await loginAs(emails.navin);
    const past = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
    await navin
      .post('/api/tasks')
      .send({ title: 'Late follow-up', dueAt: past });
    const res = await navin.get('/api/tasks?status=overdue');
    expect(res.status).toBe(200);
    expect(
      res.body.data.some(
        (t: { title: string }) => t.title === 'Late follow-up',
      ),
    ).toBe(true);
    for (const t of res.body.data)
      expect(Date.parse(t.dueAt)).toBeLessThan(Date.now());
  });

  it('rejects an unknown status filter and a date without a time zone', async () => {
    const navin = await loginAs(emails.navin);
    expect((await navin.get('/api/tasks?status=soon')).status).toBe(400);
    expect(
      (
        await navin
          .post('/api/tasks')
          .send({ title: 'X', dueAt: '2027-01-01T10:00:00' })
      ).status,
    ).toBe(400);
  });

  it("can't be assigned to someone in another workspace", async () => {
    const navin = await loginAs(emails.navin);
    expect(
      (
        await navin
          .post('/api/tasks')
          .send({ title: 'X', assigneeId: ids.barun })
      ).status,
    ).toBe(404);
    expect(
      (await navin.post('/api/tasks').send({ title: 'X', dealId: ids.pilot }))
        .status,
    ).toBe(404);
  });
});
