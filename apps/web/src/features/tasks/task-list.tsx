import { useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { FormDialog } from '@/components/form-dialog';
import { Pagination } from '@/components/pagination';
import { Empty, ErrorMessage, Loading } from '@/components/status';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import { contactName, formatDateTime } from '@/lib/format';
import type { Task } from '@/lib/types';
import { cn } from '@/lib/utils';
import {
  useDeleteTask,
  useTasks,
  useToggleTask,
  type TaskFilters,
} from './api';
import { TaskFormBody } from './task-form';

// A list of tasks with a tick box each. Used on the Tasks page and on contact/deal pages.
export function TaskList({
  filters,
  emptyText,
}: {
  filters: Omit<TaskFilters, 'page'>;
  emptyText: string;
}) {
  const [page, setPage] = useState(1);
  const tasks = useTasks({ ...filters, page });
  const toggle = useToggleTask();
  const remove = useDeleteTask();
  const [editing, setEditing] = useState<Task | null>(null);
  const [now] = useState(() => Date.now()); // "overdue" is judged once per visit, not on every render

  const onError = (error: unknown) =>
    toast.error(
      error instanceof ApiError ? error.message : 'Something went wrong',
    );

  if (tasks.isPending) return <Loading />;
  if (tasks.isError) return <ErrorMessage error={tasks.error} />;
  if (tasks.data.total === 0) return <Empty>{emptyText}</Empty>;

  return (
    <>
      <ul className="divide-y rounded-lg border">
        {tasks.data.data.map((task) => {
          const overdue =
            !task.doneAt &&
            task.dueAt !== null &&
            new Date(task.dueAt).getTime() < now;
          return (
            <li key={task.id} className="flex flex-wrap items-start gap-3 p-3">
              <input
                type="checkbox"
                className="mt-1 size-4"
                aria-label={`Mark “${task.title}” as ${task.doneAt ? 'not done' : 'done'}`}
                // Show the tick straight away while the API call runs
                checked={
                  toggle.isPending && toggle.variables.id === task.id
                    ? task.doneAt === null
                    : task.doneAt !== null
                }
                disabled={toggle.isPending}
                onChange={() => toggle.mutate(task, { onError })}
              />
              <div className="grid min-w-0 flex-1 gap-0.5">
                <span
                  className={cn(
                    'font-medium',
                    task.doneAt && 'text-muted-foreground line-through',
                  )}
                >
                  {task.title}
                </span>
                <span className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                  {task.dueAt && (
                    <span
                      className={cn(overdue && 'font-medium text-destructive')}
                    >
                      {overdue ? 'Overdue · ' : 'Due '}
                      {formatDateTime(task.dueAt)}
                    </span>
                  )}
                  {task.assignee && <span>{task.assignee.name}</span>}
                  {task.contact && (
                    <Link
                      to={`/contacts/${task.contact.id}`}
                      className="hover:underline"
                    >
                      {contactName(task.contact)}
                    </Link>
                  )}
                  {task.deal && (
                    <Link
                      to={`/deals/${task.deal.id}`}
                      className="hover:underline"
                    >
                      {task.deal.title}
                    </Link>
                  )}
                </span>
              </div>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditing(task)}
                >
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(task.id, { onError })}
                >
                  Delete
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <Pagination
        page={page}
        pageSize={tasks.data.pageSize}
        total={tasks.data.total}
        onPageChange={setPage}
      />

      <FormDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title="Edit task"
      >
        {editing && (
          <TaskFormBody task={editing} onSaved={() => setEditing(null)} />
        )}
      </FormDialog>
    </>
  );
}
