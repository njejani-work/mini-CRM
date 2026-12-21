import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { unique } from './helpers.js';

describe('rate limiting', () => {
  it('blocks the 11th login attempt for one email within 15 minutes', async () => {
    const email = unique('target');
    for (let i = 0; i < 10; i++) {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email, password: 'guess-' + i });
      expect(res.status).toBe(401);
    }
    const blocked = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'guess-11' });
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
    expect(blocked.headers).toHaveProperty('ratelimit');

    // A different email from the same IP is unaffected
    const other = await request(app)
      .post('/api/auth/login')
      .send({ email: unique('other'), password: 'x' });
    expect(other.status).toBe(401);
  });
});
