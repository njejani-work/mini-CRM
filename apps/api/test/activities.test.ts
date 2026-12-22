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

  it('edits and deletes an activity', async () => {
    const ravi = await loginAs(emails.ravi);
    const created = await ravi.post('/api/activities').send({
      type: 'note',
      body: 'First draft',
      contactId: ids.rahul,
      occurredAt: '2026-12-01T11:00:00+05:30',
    });
    const id = created.body.id;
    expect(created.body.occurredAt).toBe('2026-12-01T05:30:00.000Z'); // stored in UTC

    const edited = await ravi
      .patch(`/api/activities/${id}`)
      .send({ type: 'call', body: 'Called instead' });
    expect(edited.status).toBe(200);
    expect(edited.body).toMatchObject({ type: 'call', body: 'Called instead' });
    expect((await ravi.get(`/api/activities/${id}`)).body.body).toBe(
      'Called instead',
    );

    expect((await ravi.delete(`/api/activities/${id}`)).status).toBe(204);
    expect((await ravi.get(`/api/activities/${id}`)).status).toBe(404);
  });

  it("shows a contact's and a deal's own timeline", async () => {
    const navin = await loginAs(emails.navin);
    await navin
      .post('/api/activities')
      .send({
        type: 'meeting',
        body: 'Site visit',
        contactId: ids.rahul,
        dealId: ids.erp,
      });

    const forContact = await navin.get(`/api/contacts/${ids.rahul}/activities`);
    const forDeal = await navin.get(`/api/deals/${ids.erp}/activities`);
    expect(
      forContact.body.data.some(
        (a: { body: string }) => a.body === 'Site visit',
      ),
    ).toBe(true);
    expect(
      forDeal.body.data.some((a: { body: string }) => a.body === 'Site visit'),
    ).toBe(true);
    expect(
      (await navin.get(`/api/contacts/${ids.arnab}/activities`)).status,
    ).toBe(404);
  });

  it("can't read, change or delete another workspace's activity", async () => {
    const navin = await loginAs(emails.navin);
    const barun = await loginAs(emails.barun);
    const theirs = await barun
      .post('/api/activities')
      .send({ type: 'note', body: 'Coastal note', contactId: ids.arnab });
    const id = theirs.body.id;

    expect((await navin.get(`/api/activities/${id}`)).status).toBe(404);
    expect(
      (await navin.patch(`/api/activities/${id}`).send({ body: 'Changed' }))
        .status,
    ).toBe(404);
    expect((await navin.delete(`/api/activities/${id}`)).status).toBe(404);
    expect((await barun.get(`/api/activities/${id}`)).body.body).toBe(
      'Coastal note',
    );
  });
});
