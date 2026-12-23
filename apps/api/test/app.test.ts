import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { emails, loginAs } from './helpers.js';

describe('app-wide behaviour', () => {
  it('answers health checks without a session', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('returns ROUTE_NOT_FOUND for unknown routes', async () => {
    const navin = await loginAs(emails.navin);
    const res = await navin.get('/api/nothing-here');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
  });

  it('rejects invalid JSON and oversized bodies', async () => {
    const navin = await loginAs(emails.navin);
    const bad = await navin
      .post('/api/companies')
      .set('Content-Type', 'application/json')
      .send('{"name":');
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('INVALID_JSON');
    const big = await navin
      .post('/api/companies')
      .send({ name: 'x'.repeat(200_000) });
    expect(big.status).toBe(413);
  });

  it('sets security headers', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers).not.toHaveProperty('x-powered-by');
  });

  it('allows CORS only from the web app origin, with cookies', async () => {
    const allowed = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    expect(allowed.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173',
    );
    expect(allowed.headers['access-control-allow-credentials']).toBe('true');
    const other = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil.example');
    expect(other.headers['access-control-allow-origin']).not.toBe(
      'https://evil.example',
    );
  });

  it('serves the API description', async () => {
    const res = await request(app).get('/api/docs.json');
    expect(res.status).toBe(200);
    expect(Object.keys(res.body.paths)).toContain('/api/auth/login');
  });

  it('gives every response a request ID', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });
});
