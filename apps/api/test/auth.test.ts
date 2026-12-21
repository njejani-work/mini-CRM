import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import {
  anonymous,
  emails,
  freshLogin,
  ids,
  PASSWORD,
  unique,
} from './helpers.js';

describe('sign up', () => {
  it('creates a workspace and its owner, and starts a session', async () => {
    const agent = request.agent(app);
    const email = unique('signup');
    const res = await agent.post('/api/auth/signup').send({
      organizationName: 'Ganga Exports',
      name: 'Asha Rao',
      email,
      password: 'a-long-enough-pass',
    });
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      email,
      role: 'owner',
      organization: { name: 'Ganga Exports' },
    });
    expect(res.body.user).not.toHaveProperty('passwordHash');
    expect(res.body.csrfToken).toEqual(expect.any(String));

    const cookie = String(res.headers['set-cookie']);
    expect(cookie).toContain('sid=');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');

    // The new workspace starts empty
    const companies = await agent.get('/api/companies');
    expect(companies.status).toBe(200);
    expect(companies.body.total).toBe(0);
  });

  it('rejects short and common passwords', async () => {
    const base = { organizationName: 'X', name: 'Y', email: unique('weak') };
    const short = await anonymous()
      .post('/api/auth/signup')
      .send({ ...base, password: 'short' });
    expect(short.status).toBe(400);
    const common = await anonymous()
      .post('/api/auth/signup')
      .send({ ...base, password: 'password123' });
    expect(common.status).toBe(400);
    expect(common.body.error.details[0].message).toBe(
      'This password is too common',
    );
  });

  it('refuses an email that already has an account', async () => {
    const res = await anonymous().post('/api/auth/signup').send({
      organizationName: 'Copycat',
      name: 'Copy',
      email: emails.navin,
      password: 'a-long-enough-pass',
    });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });
});

describe('log in and out', () => {
  it('accepts an email with spaces and capitals', async () => {
    const res = await anonymous()
      .post('/api/auth/login')
      .send({ email: '  Navin@Sahyadri.EXAMPLE ', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(ids.navin);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const wrongPassword = await anonymous()
      .post('/api/auth/login')
      .send({ email: emails.priya, password: 'not-the-password' });
    const unknownEmail = await anonymous()
      .post('/api/auth/login')
      .send({ email: unique('nobody'), password: 'not-the-password' });
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });

  it('returns the signed-in user from /me', async () => {
    const agent = await freshLogin(emails.priya);
    const res = await agent.get('/api/auth/me');
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ id: ids.priya, role: 'admin' });
    expect(res.body.csrfToken).toEqual(expect.any(String));
  });

  it('ends the session on logout', async () => {
    const agent = await freshLogin(emails.priya);
    expect((await agent.post('/api/auth/logout')).status).toBe(204);
    const after = await agent.get('/api/companies');
    expect(after.status).toBe(401);
  });
});

describe('protected routes', () => {
  it('rejects requests without a session cookie', async () => {
    const res = await anonymous().get('/api/companies');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('NOT_SIGNED_IN');
  });

  it('rejects a made-up session cookie', async () => {
    const res = await anonymous()
      .get('/api/companies')
      .set('Cookie', 'sid=made-up-token');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('SESSION_EXPIRED');
  });

  it('protects every feature route', async () => {
    for (const path of [
      '/api/companies',
      '/api/contacts',
      '/api/deals',
      '/api/activities',
      '/api/tasks',
      '/api/dashboard',
      '/api/team',
      '/api/invitations',
      '/api/audit-logs',
    ]) {
      const res = await anonymous().get(path);
      expect(res.status, path).toBe(401);
    }
  });

  it('ignores the old x-org-id header', async () => {
    const res = await anonymous()
      .get('/api/companies')
      .set('x-org-id', ids.sahyadri);
    expect(res.status).toBe(401);
  });
});
