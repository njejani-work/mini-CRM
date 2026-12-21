import { useState } from 'react';
import { FormDialog } from '@/components/form-dialog';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { useMe } from '@/features/auth/use-auth';
import { cn } from '@/lib/utils';
import type { TaskStatus } from './api';
import { TaskFormBody } from './task-form';
import { TaskList } from './task-list';

const tabs: { value: TaskStatus; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'today', label: 'Due today' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'done', label: 'Done' },
  { value: 'all', label: 'All' },
];

export function TasksPage() {
  const { data: me } = useMe();
  const [status, setStatus] = useState<TaskStatus>('open');
  const [mineOnly, setMineOnly] = useState(true);
  const [creating, setCreating] = useState(false);

  return (
    <>
      <PageHeader
        title="Tasks"
        description="Follow-ups for you and your team. “Due today” uses India time."
        actions={<Button onClick={() => setCreating(true)}>New task</Button>}
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div
          role="tablist"
          aria-label="Task status"
          className="flex flex-wrap gap-1 rounded-lg bg-muted p-1"
        >
          {tabs.map((tab) => (
            <button
              key={tab.value}
              role="tab"
              aria-selected={status === tab.value}
              onClick={() => setStatus(tab.value)}
              className={cn(
                'rounded-md px-3 py-1 text-sm',
                status === tab.value
                  ? 'bg-background font-medium shadow-xs'
                  : 'text-muted-foreground',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={mineOnly}
            onChange={(e) => setMineOnly(e.target.checked)}
          />
          Only mine
        </label>
      </div>

      {/* key: a new filter starts again from page 1 */}
      <TaskList
        key={`${status}-${mineOnly}`}
        filters={{ status, assigneeId: mineOnly ? me?.id : undefined }}
        emptyText="No tasks here."
      />

      <FormDialog open={creating} onOpenChange={setCreating} title="New task">
        <TaskFormBody onSaved={() => setCreating(false)} />
      </FormDialog>
    </>
  );
}
