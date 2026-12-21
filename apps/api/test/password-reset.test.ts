import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/db.js';
import { outbox } from '../src/lib/email.js';
import { freshLogin, newWorkspace, tokenFromEmail, unique } from './helpers.js';

const forgot = (email: string) =>
  request(app).post('/api/auth/forgot-password').send({ email });
const reset = (token: string, password: string) =>
  request(app).post('/api/auth/reset-password').send({ token, password });

describe('password reset', () => {
  it('gives the same answer for unknown emails, and sends nothing', async () => {
    const before = outbox.length;
    const res = await forgot(unique('ghost'));
    expect(res.status).toBe(204);
    expect(outbox.length).toBe(before);
  });

  it('resets the password, signs out every device, and works only once', async () => {
    const { agent, email, password } = await newWorkspace();
    expect((await forgot(email)).status).toBe(204);
    const token = tokenFromEmail(email);

    expect((await reset(token, 'a-brand-new-password')).status).toBe(204);
    expect((await agent.get('/api/companies')).status).toBe(401); // old session ended

    await expect(freshLogin(email, password)).rejects.toThrow('401'); // old password gone
    await expect(
      freshLogin(email, 'a-brand-new-password'),
    ).resolves.toBeDefined();

    const again = await reset(token, 'yet-another-password');
    expect(again.status).toBe(400);
    expect(again.body.error.code).toBe('INVALID_TOKEN');
  });

  it('rejects an expired link and a weak new password', async () => {
    const { email } = await newWorkspace();
    await forgot(email);
    const token = tokenFromEmail(email);
    expect((await reset(token, 'short')).status).toBe(400);

    await prisma.passwordResetToken.updateMany({
      where: { user: { email } },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    expect((await reset(token, 'a-brand-new-password')).status).toBe(400);
  });
});
