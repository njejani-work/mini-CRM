import { describe, expect, it } from 'vitest';
import { auditCount, emails, ids, loginAs } from './helpers.js';

describe('contacts', () => {
  it('searches across first name, last name and email, with the company name', async () => {
    const navin = await loginAs(emails.navin);
    const res = await navin.get('/api/contacts?q=kaveri');
    expect(res.status).toBe(200);
    expect(res.body.total).toBeGreaterThanOrEqual(3);
    expect(res.body.data[0].company).toHaveProperty('name');
  });

  it('creates and updates a contact with audit entries', async () => {
    const navin = await loginAs(emails.navin);
    const created = await navin.post('/api/contacts').send({
      firstName: 'Meera',
      lastName: 'Iyer',
      email: 'MEERA@Example.com',
      companyId: ids.kaveri,
    });
    expect(created.status).toBe(201);
    expect(created.body.email).toBe('meera@example.com');
    const updated = await navin
      .patch(`/api/contacts/${created.body.id}`)
      .send({ phone: '+919812345678' });
    expect(updated.status).toBe(200);
    expect(await auditCount('contact', created.body.id)).toBe(2);
  });

  it('rejects a bad phone number', async () => {
    const navin = await loginAs(emails.navin);
    const res = await navin
      .post('/api/contacts')
      .send({ firstName: 'Bad', phone: '98123' });
    expect(res.status).toBe(400);
  });

  it("refuses to link a contact to another workspace's company", async () => {
    const navin = await loginAs(emails.navin);
    const res = await navin
      .post('/api/contacts')
      .send({ firstName: 'Sneaky', companyId: ids.zwigato });
    expect(res.status).toBe(404);
  });

  it("hides another workspace's contact and its timeline", async () => {
    const navin = await loginAs(emails.navin);
    expect((await navin.get(`/api/contacts/${ids.arnab}`)).status).toBe(404);
    expect(
      (await navin.get(`/api/contacts/${ids.arnab}/activities`)).status,
    ).toBe(404);
    expect((await navin.delete(`/api/contacts/${ids.arnab}`)).status).toBe(404);
  });

  it('lists a contact timeline', async () => {
    const navin = await loginAs(emails.navin);
    const res = await navin.get(`/api/contacts/${ids.rahul}/activities`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});
