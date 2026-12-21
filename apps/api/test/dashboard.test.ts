import { describe, expect, it } from 'vitest';
import { newWorkspace } from './helpers.js';

describe('dashboard', () => {
  it('starts at zero for a new workspace and counts only its own deals', async () => {
    const { agent } = await newWorkspace();
    const empty = await agent.get('/api/dashboard');
    expect(empty.status).toBe(200);
    expect(empty.body.openPipelinePaise).toBe(0);
    expect(empty.body.pipeline.map((s: { stage: string }) => s.stage)).toEqual([
      'lead',
      'qualified',
      'proposal',
    ]);

    await agent.post('/api/deals').send({ title: 'A', valuePaise: 1000000 });
    await agent
      .post('/api/deals')
      .send({ title: 'B', valuePaise: 2500000, stage: 'proposal' });
    const won = await agent
      .post('/api/deals')
      .send({ title: 'C', valuePaise: 700000 });
    await agent.patch(`/api/deals/${won.body.id}/stage`).send({ stage: 'won' });

    const res = await agent.get('/api/dashboard');
    expect(res.body.openPipelinePaise).toBe(3500000);
    expect(res.body.wonThisMonth).toEqual({ count: 1, valuePaise: 700000 });
  });
});
