import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { emails, PASSWORD } from './helpers.js';

// A client that has the session cookie but NOT the CSRF token,
// which is exactly what a malicious website can make a browser do
async function cookieOnly() {
  const agent = request.agent(app);
  const res = await agent
    .post('/api/auth/login')
    .send({ email: emails.navin, password: PASSWORD });
  return { agent, token: res.body.csrfToken as string };
}

describe('CSRF protection', () => {
  it('allows reads without the token', async () => {
    const { agent } = await cookieOnly();
    expect((await agent.get('/api/companies')).status).toBe(200);
  });

  it('blocks a write without the token', async () => {
    const { agent } = await cookieOnly();
    const res = await agent.post('/api/companies').send({ name: 'Forged' });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CSRF_FAILED');
  });

  it('blocks a write with a wrong token', async () => {
    const { agent, token } = await cookieOnly();
    const wrong = token.slice(0, -1) + (token.endsWith('A') ? 'B' : 'A');
    const res = await agent
      .post('/api/companies')
      .set('x-csrf-token', wrong)
      .send({ name: 'Forged' });
    expect(res.status).toBe(403);
  });

  it('allows a write with the right token', async () => {
    const { agent, token } = await cookieOnly();
    const res = await agent
      .post('/api/companies')
      .set('x-csrf-token', token)
      .send({ name: 'Real Co' });
    expect(res.status).toBe(201);
  });
});
