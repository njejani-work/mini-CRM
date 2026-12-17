import request from 'supertest';
import { describe, it, expect } from 'vitest';
import { app } from '../src/app.js';

const SAHYADRI = 'aaaaaaaa-0000-4000-8000-000000000111';
const ZWIGATO = 'cccccccc-2000-4000-8000-000000000005';

describe('companies', () => {
  it('hides another workspace company', async () => {
    const res = await request(app)
      .get(`/api/companies/${ZWIGATO}`)
      .set('x-org-id', SAHYADRI);
    expect(res.status).toBe(404);
  });

  it('rejects an empty name', async () => {
    const res = await request(app)
      .post('/api/companies')
      .set('x-org-id', SAHYADRI)
      .send({ name: '' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
  });
});
