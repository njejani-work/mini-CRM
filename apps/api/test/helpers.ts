import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { expect } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/db.js';
import { outbox } from '../src/lib/email.js';

export const PASSWORD = 'minicrm-dev-pass';

// Fixed IDs from prisma/seed.ts
export const ids = {
  sahyadri: 'aaaaaaaa-0000-4000-8000-000000000111',
  coastal: 'aaaaaaaa-0000-4000-8000-000000000222',
  navin: 'bbbbbbbb-1000-4000-8000-000000000001', // Sahyadri owner
  priya: 'bbbbbbbb-1000-4000-8000-000000000002', // Sahyadri admin
  barun: 'bbbbbbbb-2000-4000-8000-000000000003', // Coastal owner
  ravi: 'bbbbbbbb-1000-4000-8000-000000000004', // Sahyadri member
  kaveri: 'cccccccc-1000-4000-8000-000000000001', // Sahyadri company
  zwigato: 'cccccccc-2000-4000-8000-000000000005', // Coastal company
  rahul: 'dddddddd-1000-4000-8000-000000000001', // Sahyadri contact
  arnab: 'dddddddd-2000-4000-8000-000000000009', // Coastal contact
  erp: 'eeeeeeee-1000-4000-8000-000000000006', // Sahyadri deal
  pilot: 'eeeeeeee-2000-4000-8000-000000000008', // Coastal deal
};

export const emails = {
  navin: 'navin@sahyadri.example',
  priya: 'priya@sahyadri.example',
  ravi: 'ravi@sahyadri.example',
  barun: 'barun@coastal.example',
};

export type Agent = ReturnType<typeof request.agent>;

// A browser-like client: keeps the session cookie and sends the CSRF header on every request
async function signIn(email: string, password = PASSWORD): Promise<Agent> {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ email, password });
  if (res.status !== 200)
    throw new Error(`Login failed for ${email}: ${res.status}`);
  agent.set('x-csrf-token', res.body.csrfToken);
  return agent;
}

// Logins are rate limited (10 per email per 15 min), so each test file signs a user in once
const cache = new Map<string, Promise<Agent>>();
export function loginAs(email: string) {
  if (!cache.has(email)) cache.set(email, signIn(email));
  return cache.get(email)!;
}

// A fresh login that tests may log out or invalidate without affecting other tests
export const freshLogin = signIn;

export const anonymous = () => request(app);

export const unique = (prefix: string) =>
  `${prefix}-${randomUUID().slice(0, 8)}@test.example`;

// Creates a brand-new workspace with its owner signed in. Use it when a test changes data
// that other tests count on (passwords, totals, members).
export async function newWorkspace(name = 'Test Workspace') {
  const agent = request.agent(app);
  const email = unique('owner');
  const res = await agent.post('/api/auth/signup').send({
    organizationName: name,
    name: 'Test Owner',
    email,
    password: 'a-long-enough-pass',
  });
  expect(res.status).toBe(201);
  agent.set('x-csrf-token', res.body.csrfToken);
  return { agent, email, password: 'a-long-enough-pass', user: res.body.user };
}

// The link token from the latest email sent to this address
export function tokenFromEmail(to: string) {
  const mail = [...outbox].reverse().find((m) => m.to === to);
  if (!mail) throw new Error(`No email sent to ${to}`);
  const match = /token=([A-Za-z0-9_-]+)/.exec(mail.text);
  if (!match) throw new Error('No token in email');
  return match[1];
}

// Invites someone into the inviter's workspace and accepts it; returns their signed-in agent
export async function addMember(
  inviter: Agent,
  role: 'admin' | 'member' = 'member',
) {
  const email = unique(role);
  const invite = await inviter.post('/api/invitations').send({ email, role });
  expect(invite.status).toBe(201);
  const agent = request.agent(app);
  const accepted = await agent.post('/api/auth/accept-invite').send({
    token: tokenFromEmail(email),
    name: `New ${role}`,
    password: 'a-long-enough-pass',
  });
  expect(accepted.status).toBe(201);
  agent.set('x-csrf-token', accepted.body.csrfToken);
  return { agent, email, user: accepted.body.user };
}

export const auditCount = (entity: string, entityId: string) =>
  prisma.auditLog.count({ where: { entity, entityId } });
