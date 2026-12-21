import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { ConfirmDelete } from '@/components/confirm-delete';
import { DetailList, Section } from '@/components/detail';
import { FormDialog } from '@/components/form-dialog';
import { PageHeader } from '@/components/page-header';
import { ErrorMessage, Loading } from '@/components/status';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import { useMe } from '@/features/auth/use-auth';
import { ActivityTimeline } from '@/features/activities/activity-timeline';
import { TaskFormBody } from '@/features/tasks/task-form';
import { TaskList } from '@/features/tasks/task-list';
import {
  contactName,
  formatDate,
  formatDay,
  formatPaise,
  STAGE_LABELS,
} from '@/lib/format';
import { useDeal, useDeleteDeal } from './api';
import { DealFormBody } from './deal-form';

export function DealDetailPage() {
  const { id = '' } = useParams();
  const deal = useDeal(id);
  const { data: me } = useMe();
  const canSeeHistory = me?.role === 'owner' || me?.role === 'admin';
  const remove = useDeleteDeal();
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<'edit' | 'task' | null>(null);
  const close = () => setDialog(null);

  if (deal.isPending) return <Loading />;
  if (deal.isError) return <ErrorMessage error={deal.error} />;
  const d = deal.data;

  async function onDelete() {
    try {
      await remove.mutateAsync(id);
      toast.success(`${d.title} deleted`);
      navigate('/deals', { replace: true });
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : 'Could not delete',
      );
    }
  }

  return (
    <div className="grid gap-8">
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {d.title}
            <Badge variant={d.stage === 'won' ? 'default' : 'secondary'}>
              {STAGE_LABELS[d.stage]}
            </Badge>
          </span>
        }
        description={
          <Link to="/deals" className="hover:underline">
            ← Pipeline
          </Link>
        }
        actions={
          <>
            {canSeeHistory && (
              <Button variant="ghost" size="sm" asChild>
                <Link to={`/audit?entity=deal&entityId=${id}`}>History</Link>
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDialog('edit')}
            >
              Edit
            </Button>
            <ConfirmDelete
              title={`Delete ${d.title}?`}
              description="Its activities and tasks are deleted too."
              onConfirm={onDelete}
              disabled={remove.isPending}
            />
          </>
        }
      />

      <DetailList
        items={[
          { label: 'Value', value: formatPaise(d.valuePaise) },
          {
            label: 'Expected close',
            value: d.expectedClose && formatDay(d.expectedClose),
          },
          {
            label: 'Company',
            value: d.company && (
              <Link
                to={`/companies/${d.company.id}`}
                className="underline underline-offset-4"
              >
                {d.company.name}
              </Link>
            ),
          },
          {
            label: 'Contact',
            value: d.contact && (
              <Link
                to={`/contacts/${d.contact.id}`}
                className="underline underline-offset-4"
              >
                {contactName(d.contact)}
              </Link>
            ),
          },
          { label: 'Owner', value: d.owner?.name },
          { label: 'Created', value: formatDate(d.createdAt) },
        ]}
      />

      <div className="grid gap-8 lg:grid-cols-2">
        <Section
          title="Tasks"
          actions={
            <Button
              size="sm"
              variant="outline"
              onClick={() => setDialog('task')}
            >
              Add task
            </Button>
          }
        >
          <TaskList
            filters={{ status: 'all', dealId: id }}
            emptyText="No tasks for this deal."
          />
        </Section>
        <ActivityTimeline dealId={id} />
      </div>

      <FormDialog
        open={dialog === 'edit'}
        onOpenChange={close}
        title="Edit deal"
      >
        <DealFormBody deal={d} onSaved={close} />
      </FormDialog>
      <FormDialog
        open={dialog === 'task'}
        onOpenChange={close}
        title="New task"
      >
        <TaskFormBody
          defaults={{ dealId: id, contactId: d.contactId ?? undefined }}
          onSaved={close}
        />
      </FormDialog>
    </div>
  );
}
