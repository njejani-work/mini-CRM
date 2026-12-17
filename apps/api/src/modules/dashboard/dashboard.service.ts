import { prisma } from '../../db.js';
import { istMonthStart } from '../../lib/dates.js';

const OPEN_STAGES = ['lead', 'qualified', 'proposal'] as const;

export async function getDashboard(orgId: string) {
  const now = new Date();

  const [byStage, wonThisMonth, overdueTasks] = await Promise.all([
    // Open pipeline: count and value per stage
    prisma.deal.groupBy({
      by: ['stage'],
      where: { organizationId: orgId, stage: { in: [...OPEN_STAGES] } },
      _count: { _all: true },
      _sum: { valuePaise: true },
    }),
    // Deals won since the 1st of this month, India time
    prisma.deal.aggregate({
      where: {
        organizationId: orgId,
        stage: 'won',
        updatedAt: { gte: istMonthStart(now) },
      },
      _count: { _all: true },
      _sum: { valuePaise: true },
    }),
    prisma.task.count({
      where: { organizationId: orgId, doneAt: null, dueAt: { lt: now } },
    }),
  ]);

  // Every open stage appears, in pipeline order, even with no deals
  const pipeline = OPEN_STAGES.map((stage) => {
    const row = byStage.find((r) => r.stage === stage);
    return {
      stage,
      count: row?._count._all ?? 0,
      valuePaise: Number(row?._sum.valuePaise ?? 0),
    };
  });

  return {
    pipeline,
    openPipelinePaise: pipeline.reduce((sum, s) => sum + s.valuePaise, 0),
    wonThisMonth: {
      count: wonThisMonth._count._all,
      valuePaise: Number(wonThisMonth._sum.valuePaise ?? 0),
    },
    overdueTasks,
  };
}
