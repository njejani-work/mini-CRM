import request from 'supertest';
import { describe, it, expect } from 'vitest';
import { app } from '../src/app.js';

const SAHYADRI = 'aaaaaaaa-0000-4000-8000-000000000111';
const PILOT = 'eeeeeeee-2000-4000-8000-000000000008';

describe('deals', () => {
  it('creates a deal and moves it to won', async () => {
    const created = await request(app)
      .post('/api/deals')
      .set('x-org-id', SAHYADRI)
      .send({
        title: 'Test deal',
        valuePaise: 4500000,
        expectedClose: '2027-01-31',
      });
    expect(created.status).toBe(201);
    expect(created.body.valuePaise).toBe(4500000);

    const moved = await request(app)
      .patch(`/api/deals/${created.body.id}/stage`)
      .set('x-org-id', SAHYADRI)
      .send({ stage: 'won' });
    expect(moved.status).toBe(200);
    expect(moved.body.stage).toBe('won');
  });

  it('rejects rupees with decimals', async () => {
    const res = await request(app)
      .post('/api/deals')
      .set('x-org-id', SAHYADRI)
      .send({ title: 'Bad money', valuePaise: 12.5 });
    expect(res.status).toBe(400);
  });

  it('hides another workspace deal', async () => {
    const res = await request(app)
      .get(`/api/deals/${PILOT}`)
      .set('x-org-id', SAHYADRI);
    expect(res.status).toBe(404);
  });
});
