import { describe, expect, it } from 'vitest';
import {
  addMember,
  emails,
  freshLogin,
  ids,
  loginAs,
  newWorkspace,
} from './helpers.js';

describe('who can see and change the team', () => {
  it('lets every role list members, without password hashes', async () => {
    const ravi = await loginAs(emails.ravi);
    const res = await ravi.get('/api/team');
    expect(res.status).toBe(200);
    expect(res.body.data.map((m: { id: string }) => m.id)).toEqual(
      expect.arrayContaining([ids.navin, ids.priya, ids.ravi]),
    );
    expect(res.body.data.map((m: { id: string }) => m.id)).not.toContain(
      ids.barun,
    );
    expect(res.body.data[0]).not.toHaveProperty('passwordHash');
  });

  it('stops members from inviting, reading audit logs or removing people', async () => {
    const ravi = await loginAs(emails.ravi);
    expect(
      (await ravi.post('/api/invitations').send({ email: 'x@test.example' }))
        .status,
    ).toBe(403);
    expect((await ravi.get('/api/invitations')).status).toBe(403);
    expect((await ravi.get('/api/audit-logs')).status).toBe(403);
    expect((await ravi.delete(`/api/team/${ids.priya}`)).status).toBe(403);
    expect(
      (await ravi.patch(`/api/team/${ids.priya}/role`).send({ role: 'member' }))
        .status,
    ).toBe(403);
  });

  it('lets admins read audit logs and invite members, but not admins', async () => {
    const priya = await loginAs(emails.priya);
    expect((await priya.get('/api/audit-logs')).status).toBe(200);
    const asAdmin = await priya
      .post('/api/invitations')
      .send({ email: 'boss@test.example', role: 'admin' });
    expect(asAdmin.status).toBe(403);
  });

  it('lets only the owner change roles, never their own', async () => {
    const { agent: owner, user } = await newWorkspace();
    const member = await addMember(owner, 'member');

    const promoted = await owner
      .patch(`/api/team/${member.user.id}/role`)
      .send({ role: 'admin' });
    expect(promoted.status).toBe(200);
    expect(promoted.body.role).toBe('admin');

    // The promotion takes effect on the member's very next request
    expect((await member.agent.get('/api/audit-logs')).status).toBe(200);

    expect(
      (await owner.patch(`/api/team/${user.id}/role`).send({ role: 'member' }))
        .status,
    ).toBe(400);
    expect(
      (
        await owner
          .patch(`/api/team/${member.user.id}/role`)
          .send({ role: 'owner' })
      ).status,
    ).toBe(400);
  });

  it('removes a member: signed out at once, unable to sign in, history kept', async () => {
    const { agent: owner } = await newWorkspace();
    const member = await addMember(owner, 'member');
    const note = await owner
      .post('/api/companies')
      .send({ name: 'Before removal' });
    expect(note.status).toBe(201);

    expect((await owner.delete(`/api/team/${member.user.id}`)).status).toBe(
      204,
    );
    expect((await member.agent.get('/api/companies')).status).toBe(401);
    await expect(
      freshLogin(member.email, 'a-long-enough-pass'),
    ).rejects.toThrow('401');

    const team = await owner.get('/api/team');
    expect(team.body.data.map((m: { id: string }) => m.id)).not.toContain(
      member.user.id,
    );
    expect(
      (
        await owner
          .post('/api/tasks')
          .send({ title: 'X', assigneeId: member.user.id })
      ).status,
    ).toBe(404);
  });

  it('lets admins remove members but not other admins or the owner', async () => {
    const { agent: owner, user: ownerUser } = await newWorkspace();
    const admin = await addMember(owner, 'admin');
    const otherAdmin = await addMember(owner, 'admin');
    const member = await addMember(owner, 'member');

    expect(
      (await admin.agent.delete(`/api/team/${otherAdmin.user.id}`)).status,
    ).toBe(403);
    expect((await admin.agent.delete(`/api/team/${ownerUser.id}`)).status).toBe(
      403,
    );
    expect(
      (await admin.agent.delete(`/api/team/${admin.user.id}`)).status,
    ).toBe(400);
    expect(
      (await admin.agent.delete(`/api/team/${member.user.id}`)).status,
    ).toBe(204);
  });

  it("can't touch another workspace's members", async () => {
    const navin = await loginAs(emails.navin);
    expect((await navin.delete(`/api/team/${ids.barun}`)).status).toBe(404);
    expect(
      (
        await navin
          .patch(`/api/team/${ids.barun}/role`)
          .send({ role: 'member' })
      ).status,
    ).toBe(404);
  });
});
