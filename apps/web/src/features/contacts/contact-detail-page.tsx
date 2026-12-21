import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { ConfirmDelete } from '@/components/confirm-delete';
import { DetailList, Section } from '@/components/detail';
import { FormDialog } from '@/components/form-dialog';
import { PageHeader } from '@/components/page-header';
import { ErrorMessage, Loading } from '@/components/status';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import { useMe } from '@/features/auth/use-auth';
import { ActivityTimeline } from '@/features/activities/activity-timeline';
import { DealFormBody } from '@/features/deals/deal-form';
import { DealMiniList } from '@/features/deals/deal-mini-list';
import { TaskFormBody } from '@/features/tasks/task-form';
import { TaskList } from '@/features/tasks/task-list';
import { contactName, formatDate } from '@/lib/format';
import { useContact, useDeleteContact } from './api';
import { ContactFormBody } from './contact-form';

export function ContactDetailPage() {
  const { id = '' } = useParams();
  const contact = useContact(id);
  const { data: me } = useMe();
  const canSeeHistory = me?.role === 'owner' || me?.role === 'admin';
  const remove = useDeleteContact();
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<'edit' | 'deal' | 'task' | null>(null);
  const close = () => setDialog(null);

  if (contact.isPending) return <Loading />;
  if (contact.isError) return <ErrorMessage error={contact.error} />;
  const c = contact.data;
  const name = contactName(c);

  async function onDelete() {
    try {
      await remove.mutateAsync(id);
      toast.success(`${name} deleted`);
      navigate('/contacts', { replace: true });
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : 'Could not delete',
      );
    }
  }

  return (
    <div className="grid gap-8">
      <PageHeader
        title={name}
        description={
          <Link to="/contacts" className="hover:underline">
            ← All contacts
          </Link>
        }
        actions={
          <>
            {canSeeHistory && (
              <Button variant="ghost" size="sm" asChild>
                <Link to={`/audit?entity=contact&entityId=${id}`}>History</Link>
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
              title={`Delete ${name}?`}
              description="Their activities and tasks are deleted too. Deals stay, without this contact."
              onConfirm={onDelete}
              disabled={remove.isPending}
            />
          </>
        }
      />

      <DetailList
        items={[
          {
            label: 'Email',
            value: c.email && (
              <a
                href={`mailto:${c.email}`}
                className="underline underline-offset-4"
              >
                {c.email}
              </a>
            ),
          },
          {
            label: 'Phone',
            value: c.phone && (
              <a
                href={`tel:${c.phone}`}
                className="underline underline-offset-4"
              >
                {c.phone}
              </a>
            ),
          },
          {
            label: 'Company',
            value: c.company && (
              <Link
                to={`/companies/${c.company.id}`}
                className="underline underline-offset-4"
              >
                {c.company.name}
              </Link>
            ),
          },
          { label: 'Added', value: formatDate(c.createdAt) },
        ]}
      />

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="grid content-start gap-8">
          <Section
            title="Deals"
            actions={
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDialog('deal')}
              >
                Add deal
              </Button>
            }
          >
            <DealMiniList filters={{ contactId: id }} />
          </Section>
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
              filters={{ status: 'all', contactId: id }}
              emptyText="No tasks for this contact."
            />
          </Section>
        </div>
        <ActivityTimeline contactId={id} />
      </div>

      <FormDialog
        open={dialog === 'edit'}
        onOpenChange={close}
        title="Edit contact"
      >
        <ContactFormBody contact={c} onSaved={close} />
      </FormDialog>
      <FormDialog
        open={dialog === 'deal'}
        onOpenChange={close}
        title="New deal"
      >
        <DealFormBody
          defaults={{ contactId: id, companyId: c.companyId ?? undefined }}
          onSaved={close}
        />
      </FormDialog>
      <FormDialog
        open={dialog === 'task'}
        onOpenChange={close}
        title="New task"
      >
        <TaskFormBody defaults={{ contactId: id }} onSaved={close} />
      </FormDialog>
    </div>
  );
}
