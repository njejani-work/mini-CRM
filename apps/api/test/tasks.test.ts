import { describe, expect, it } from 'vitest';
import { istTodayRange } from '../src/lib/dates.js';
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

  it('edits a task, including clearing its due date', async () => {
    const navin = await loginAs(emails.navin);
    const created = await navin.post('/api/tasks').send({
      title: 'Draft proposal',
      dueAt: '2027-01-10T10:00:00+05:30',
    });
    const id = created.body.id;

    const edited = await navin
      .patch(`/api/tasks/${id}`)
      .send({ title: 'Send proposal', assigneeId: ids.priya, dueAt: null });
    expect(edited.status).toBe(200);
    expect(edited.body.title).toBe('Send proposal');
    expect(edited.body.assignee.id).toBe(ids.priya);
    expect(edited.body.dueAt).toBeNull();

    const fetched = await navin.get(`/api/tasks/${id}`);
    expect(fetched.body.title).toBe('Send proposal');
  });

  it("filters today's tasks by the India calendar day", async () => {
    const navin = await loginAs(emails.navin);
    // One minute after midnight India time today: always "today", whatever the time now
    const { start, end } = istTodayRange();
    const dueToday = new Date(start.getTime() + 60_000).toISOString();
    const dueTomorrow = new Date(end.getTime() + 60_000).toISOString();
    await navin
      .post('/api/tasks')
      .send({ title: 'Due today', dueAt: dueToday });
    await navin
      .post('/api/tasks')
      .send({ title: 'Due tomorrow', dueAt: dueTomorrow });

    const res = await navin.get('/api/tasks?status=today&pageSize=100');
    const titles = res.body.data.map((t: { title: string }) => t.title);
    expect(titles).toContain('Due today');
    expect(titles).not.toContain('Due tomorrow');
  });

  it('lists done tasks and all tasks', async () => {
    const navin = await loginAs(emails.navin);
    const task = await navin.post('/api/tasks').send({ title: 'Finished job' });
    await navin.post(`/api/tasks/${task.body.id}/complete`);

    const done = await navin.get('/api/tasks?status=done&pageSize=100');
    expect(
      done.body.data.every((t: { doneAt: string | null }) => t.doneAt !== null),
    ).toBe(true);
    expect(
      done.body.data.some((t: { id: string }) => t.id === task.body.id),
    ).toBe(true);

    const all = await navin.get('/api/tasks?status=all&pageSize=100');
    expect(all.body.total).toBeGreaterThanOrEqual(done.body.total);
  });

  it('deletes a task, after which it is gone', async () => {
    const navin = await loginAs(emails.navin);
    const task = await navin.post('/api/tasks').send({ title: 'Temporary' });
    expect((await navin.delete(`/api/tasks/${task.body.id}`)).status).toBe(204);
    expect((await navin.get(`/api/tasks/${task.body.id}`)).status).toBe(404);
  });

  it("can't read, change or delete another workspace's task", async () => {
    const navin = await loginAs(emails.navin);
    const barun = await loginAs(emails.barun);
    const theirs = await barun
      .post('/api/tasks')
      .send({ title: 'Coastal only' });
    const id = theirs.body.id;

    expect((await navin.get(`/api/tasks/${id}`)).status).toBe(404);
    expect(
      (await navin.patch(`/api/tasks/${id}`).send({ title: 'Mine now' }))
        .status,
    ).toBe(404);
    expect((await navin.post(`/api/tasks/${id}/complete`)).status).toBe(404);
    expect((await navin.delete(`/api/tasks/${id}`)).status).toBe(404);
    expect((await barun.get(`/api/tasks/${id}`)).body.title).toBe(
      'Coastal only',
    ); // untouched
  });
});
