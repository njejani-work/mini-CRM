import { describe, expect, it } from 'vitest';
import { prisma } from '../src/db.js';
import { emails, ids, loginAs } from './helpers.js';

describe('deals', () => {
  it('creates a deal in paise and moves it to won, recording the stage change', async () => {
    const navin = await loginAs(emails.navin);
    const created = await navin.post('/api/deals').send({
      title: 'Test deal',
      valuePaise: 4500000,
      expectedClose: '2027-01-31',
      companyId: ids.kaveri,
    });
    expect(created.status).toBe(201);
    expect(created.body.valuePaise).toBe(4500000);
    expect(created.body.stage).toBe('lead');
    expect(created.body.company.id).toBe(ids.kaveri);

    const moved = await navin
      .patch(`/api/deals/${created.body.id}/stage`)
      .send({ stage: 'won' });
    expect(moved.status).toBe(200);
    expect(moved.body.stage).toBe('won');

    const entry = await prisma.auditLog.findFirst({
      where: { entity: 'deal', entityId: created.body.id, action: 'update' },
    });
    expect(entry?.actorId).toBe(ids.navin);
    expect(entry?.changes).toMatchObject({
      stage: { from: 'lead', to: 'won' },
    });
  });

  it('rejects money with decimals, negative money and unknown stages', async () => {
    const navin = await loginAs(emails.navin);
    expect(
      (await navin.post('/api/deals').send({ title: 'X', valuePaise: 12.5 }))
        .status,
    ).toBe(400);
    expect(
      (await navin.post('/api/deals').send({ title: 'X', valuePaise: -1 }))
        .status,
    ).toBe(400);
    expect(
      (
        await navin
          .patch(`/api/deals/${ids.erp}/stage`)
          .send({ stage: 'maybe' })
      ).status,
    ).toBe(400);
  });

  it('filters by stage', async () => {
    const navin = await loginAs(emails.navin);
    const res = await navin.get('/api/deals?stage=proposal');
    expect(res.status).toBe(200);
    for (const deal of res.body.data) expect(deal.stage).toBe('proposal');
  });

  it("hides another workspace's deal and refuses cross-workspace links", async () => {
    const navin = await loginAs(emails.navin);
    expect((await navin.get(`/api/deals/${ids.pilot}`)).status).toBe(404);
    expect(
      (
        await navin
          .patch(`/api/deals/${ids.pilot}/stage`)
          .send({ stage: 'lost' })
      ).status,
    ).toBe(404);
    const linked = await navin
      .post('/api/deals')
      .send({ title: 'X', valuePaise: 100, contactId: ids.arnab });
    expect(linked.status).toBe(404);
  });

  it('deletes a deal', async () => {
    const navin = await loginAs(emails.navin);
    const created = await navin
      .post('/api/deals')
      .send({ title: 'Short-lived', valuePaise: 100 });
    expect((await navin.delete(`/api/deals/${created.body.id}`)).status).toBe(
      204,
    );
    expect((await navin.get(`/api/deals/${created.body.id}`)).status).toBe(404);
  });
});
