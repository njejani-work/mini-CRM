import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/db.js';
import { outbox } from '../src/lib/email.js';
import {
  emails,
  loginAs,
  newWorkspace,
  tokenFromEmail,
  unique,
} from './helpers.js';

const accept = (token: string, name = 'Invited Person') =>
  request
    .agent(app)
    .post('/api/auth/accept-invite')
    .send({ token, name, password: 'a-long-enough-pass' });

describe('invitations', () => {
  it('emails a link; accepting it joins the right workspace with the right role', async () => {
    const { agent: owner, user: ownerUser } = await newWorkspace('Inviting Co');
    const email = unique('invitee');
    const invite = await owner
      .post('/api/invitations')
      .send({ email, role: 'admin' });
    expect(invite.status).toBe(201);
    expect(invite.body).not.toHaveProperty('tokenHash');

    const mail = outbox.at(-1)!;
    expect(mail.to).toBe(email);
    expect(mail.subject).toContain('Inviting Co');

    const pending = await owner.get('/api/invitations');
    expect(pending.body.data.map((i: { email: string }) => i.email)).toContain(
      email,
    );

    const accepted = await accept(tokenFromEmail(email));
    expect(accepted.status).toBe(201);
    expect(accepted.body.user).toMatchObject({
      email,
      role: 'admin',
      organization: { id: ownerUser.organization.id },
    });
    expect(String(accepted.headers['set-cookie'])).toContain('sid=');
  });

  it('works only once', async () => {
    const { agent: owner } = await newWorkspace();
    const email = unique('once');
    await owner.post('/api/invitations').send({ email });
    const token = tokenFromEmail(email);
    expect((await accept(token)).status).toBe(201);
    const again = await accept(token);
    expect(again.status).toBe(400);
    expect(again.body.error.code).toBe('INVALID_TOKEN');
  });

  it('expires', async () => {
    const { agent: owner } = await newWorkspace();
    const email = unique('late');
    await owner.post('/api/invitations').send({ email });
    await prisma.invitation.updateMany({
      where: { email },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    expect((await accept(tokenFromEmail(email))).status).toBe(400);
  });

  it('can be revoked', async () => {
    const { agent: owner } = await newWorkspace();
    const email = unique('revoked');
    const invite = await owner.post('/api/invitations').send({ email });
    expect(
      (await owner.delete(`/api/invitations/${invite.body.id}`)).status,
    ).toBe(204);
    expect((await accept(tokenFromEmail(email))).status).toBe(400);
  });

  it('a newer invite to the same person replaces the older one', async () => {
    const { agent: owner } = await newWorkspace();
    const email = unique('twice');
    await owner.post('/api/invitations').send({ email });
    const oldToken = tokenFromEmail(email);
    await owner.post('/api/invitations').send({ email });
    expect((await accept(oldToken)).status).toBe(400);
    expect((await accept(tokenFromEmail(email))).status).toBe(201);
  });

  it('refuses someone who already has an account', async () => {
    const navin = await loginAs(emails.navin);
    const res = await navin
      .post('/api/invitations')
      .send({ email: emails.barun });
    expect(res.status).toBe(409);
  });

  it("can't revoke another workspace's invitation", async () => {
    const { agent: owner } = await newWorkspace();
    const invite = await owner
      .post('/api/invitations')
      .send({ email: unique('mine') });
    const navin = await loginAs(emails.navin);
    expect(
      (await navin.delete(`/api/invitations/${invite.body.id}`)).status,
    ).toBe(404);
  });

  it('rejects a made-up token', async () => {
    expect((await accept('x'.repeat(43))).status).toBe(400);
  });
});
