import { describe, expect, it } from 'vitest';
import { auditCount, emails, ids, loginAs } from './helpers.js';

describe('companies', () => {
  it('creates, reads, updates and deletes, writing an audit entry for each change', async () => {
    const navin = await loginAs(emails.navin);
    const created = await navin.post('/api/companies').send({
      name: 'Tapti Textiles',
      city: 'Surat',
      gstin: '24aaacr5055k1z5',
    });
    expect(created.status).toBe(201);
    expect(created.body.gstin).toBe('24AAACR5055K1Z5'); // stored upper-case
    const id = created.body.id;

    expect((await navin.get(`/api/companies/${id}`)).body.name).toBe(
      'Tapti Textiles',
    );
    const updated = await navin
      .patch(`/api/companies/${id}`)
      .send({ city: 'Vadodara' });
    expect(updated.body.city).toBe('Vadodara');
    expect((await navin.delete(`/api/companies/${id}`)).status).toBe(204);
    expect((await navin.get(`/api/companies/${id}`)).status).toBe(404);

    expect(await auditCount('company', id)).toBe(3); // create, update, delete
  });

  it('validates input', async () => {
    const navin = await loginAs(emails.navin);
    const empty = await navin.post('/api/companies').send({ name: '' });
    expect(empty.status).toBe(400);
    expect(empty.body.error.code).toBe('VALIDATION_FAILED');
    const badGstin = await navin
      .post('/api/companies')
      .send({ name: 'X', gstin: 'NOT-A-GSTIN' });
    expect(badGstin.status).toBe(400);
    const badId = await navin.get('/api/companies/not-a-uuid');
    expect(badId.status).toBe(400);
  });

  it('searches by name within the workspace only', async () => {
    const navin = await loginAs(emails.navin);
    const res = await navin.get('/api/companies?q=kaveri');
    expect(res.status).toBe(200);
    expect(res.body.data.map((c: { id: string }) => c.id)).toContain(
      ids.kaveri,
    );
  });

  it("hides another workspace's company for every method", async () => {
    const navin = await loginAs(emails.navin);
    expect((await navin.get(`/api/companies/${ids.zwigato}`)).status).toBe(404);
    expect(
      (
        await navin
          .patch(`/api/companies/${ids.zwigato}`)
          .send({ city: 'Hacked' })
      ).status,
    ).toBe(404);
    expect((await navin.delete(`/api/companies/${ids.zwigato}`)).status).toBe(
      404,
    );
    const list = await navin.get('/api/companies?pageSize=100');
    expect(list.body.data.map((c: { id: string }) => c.id)).not.toContain(
      ids.zwigato,
    );
  });
});
