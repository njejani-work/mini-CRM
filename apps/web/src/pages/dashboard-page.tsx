import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { PageHeader } from '@/components/page-header';
import { ErrorMessage, Loading } from '@/components/status';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useMe } from '@/features/auth/use-auth';
import { TaskList } from '@/features/tasks/task-list';
import { api } from '@/lib/api';
import { formatPaise, STAGE_LABELS } from '@/lib/format';
import type { Dashboard } from '@/lib/types';

function useDashboard() {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get<Dashboard>('/dashboard'),
  });
}

export function DashboardPage() {
  const { data: user } = useMe();
  const dashboard = useDashboard();

  return (
    <div className="grid gap-8">
      <PageHeader
        title={`Welcome, ${user?.name ?? ''}`}
        description={user?.organization.name}
      />

      {dashboard.isPending ? (
        <Loading />
      ) : dashboard.isError ? (
        <ErrorMessage error={dashboard.error} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat
              label="Open pipeline"
              value={formatPaise(dashboard.data.openPipelinePaise)}
              to="/deals"
            />
            <Stat
              label="Won this month"
              value={formatPaise(dashboard.data.wonThisMonth.valuePaise)}
              note={`${dashboard.data.wonThisMonth.count} ${dashboard.data.wonThisMonth.count === 1 ? 'deal' : 'deals'}`}
            />
            <Stat
              label="Overdue tasks"
              value={String(dashboard.data.overdueTasks)}
              to="/tasks"
              alert={dashboard.data.overdueTasks > 0}
            />
          </div>
          <PipelineChart pipeline={dashboard.data.pipeline} />
        </>
      )}

      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">My tasks due today</h2>
        <TaskList
          filters={{ status: 'today', assigneeId: user?.id }}
          emptyText="Nothing due today."
        />
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  note,
  to,
  alert,
}: {
  label: string;
  value: string;
  note?: string;
  to?: string;
  alert?: boolean;
}) {
  const body = (
    <Card className="h-full">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className={alert ? 'text-3xl text-destructive' : 'text-3xl'}>
          {value}
        </CardTitle>
        {note && <p className="text-xs text-muted-foreground">{note}</p>}
      </CardHeader>
    </Card>
  );
  return to ? (
    <Link
      to={to}
      className="rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      {body}
    </Link>
  ) : (
    body
  );
}

// Value of open deals per stage, as horizontal bars. One series, so one colour and no legend;
// every bar carries its own label, so the numbers never depend on reading the bar length.
function PipelineChart({ pipeline }: { pipeline: Dashboard['pipeline'] }) {
  const max = Math.max(...pipeline.map((s) => s.valuePaise), 1);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Open pipeline by stage</CardTitle>
        <CardDescription>Value of deals not yet won or lost</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-3" aria-label="Open pipeline by stage">
          {pipeline.map((s) => (
            <li
              key={s.stage}
              className="grid grid-cols-[6rem_1fr] items-center gap-3 text-sm sm:grid-cols-[7rem_1fr_9rem]"
              title={`${STAGE_LABELS[s.stage]}: ${formatPaise(s.valuePaise)} across ${s.count} deals`}
            >
              <span className="text-muted-foreground">
                {STAGE_LABELS[s.stage]}
              </span>
              <span className="h-3 rounded-r-[4px] bg-muted" aria-hidden>
                <span
                  className="block h-full rounded-r-[4px] bg-primary"
                  style={{ width: `${(s.valuePaise / max) * 100}%` }}
                />
              </span>
              <span className="col-start-2 tabular-nums sm:col-start-auto sm:text-right">
                {formatPaise(s.valuePaise)} · {s.count}{' '}
                {s.count === 1 ? 'deal' : 'deals'}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
