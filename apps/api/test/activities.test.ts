import { describe, expect, it } from 'vitest';
import { emails, ids, loginAs } from './helpers.js';

describe('activities', () => {
  it('takes the author from the session, not from the request', async () => {
    const ravi = await loginAs(emails.ravi);
    const res = await ravi.post('/api/activities').send({
      type: 'call',
      body: 'Discussed renewal',
      contactId: ids.rahul,
      authorId: ids.navin,
    });
    expect(res.status).toBe(201);
    expect(res.body.author.id).toBe(ids.ravi); // the extra authorId field was ignored
  });

  it('needs a contact or a deal', async () => {
    const ravi = await loginAs(emails.ravi);
    const res = await ravi
      .post('/api/activities')
      .send({ type: 'note', body: 'Floating note' });
    expect(res.status).toBe(400);
  });

  it("can't be linked to another workspace's records", async () => {
    const ravi = await loginAs(emails.ravi);
    expect(
      (
        await ravi
          .post('/api/activities')
          .send({ type: 'note', body: 'x', contactId: ids.arnab })
      ).status,
    ).toBe(404);
    expect(
      (
        await ravi
          .post('/api/activities')
          .send({ type: 'note', body: 'x', dealId: ids.pilot })
      ).status,
    ).toBe(404);
  });

  it('lists newest first and filters by type', async () => {
    const ravi = await loginAs(emails.ravi);
    const res = await ravi.get('/api/activities?type=call');
    expect(res.status).toBe(200);
    for (const a of res.body.data) expect(a.type).toBe('call');
    const times = res.body.data.map((a: { occurredAt: string }) =>
      Date.parse(a.occurredAt),
    );
    expect(times).toEqual([...times].sort((x, y) => y - x));
  });
});
