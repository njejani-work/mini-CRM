import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { ConfirmDelete } from '@/components/confirm-delete';
import { DetailList, Section } from '@/components/detail';
import { FormDialog } from '@/components/form-dialog';
import { PageHeader } from '@/components/page-header';
import { Empty, ErrorMessage, Loading } from '@/components/status';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import { useContacts } from '@/features/contacts/api';
import { ContactFormBody } from '@/features/contacts/contact-form';
import { DealFormBody } from '@/features/deals/deal-form';
import { DealMiniList } from '@/features/deals/deal-mini-list';
import { contactName, formatDate } from '@/lib/format';
import { useCompany, useDeleteCompany } from './api';
import { CompanyFormBody } from './company-form';

export function CompanyDetailPage() {
  const { id = '' } = useParams();
  const company = useCompany(id);
  const contacts = useContacts({ companyId: id, page: 1, pageSize: 50 });
  const remove = useDeleteCompany();
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<'edit' | 'contact' | 'deal' | null>(
    null,
  );
  const close = () => setDialog(null);

  if (company.isPending) return <Loading />;
  if (company.isError) return <ErrorMessage error={company.error} />;
  const c = company.data;

  async function onDelete() {
    try {
      await remove.mutateAsync(id);
      toast.success(`${c.name} deleted`);
      navigate('/companies', { replace: true });
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : 'Could not delete',
      );
    }
  }

  return (
    <div className="grid gap-8">
      <PageHeader
        title={c.name}
        description={
          <Link to="/companies" className="hover:underline">
            ← All companies
          </Link>
        }
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDialog('edit')}
            >
              Edit
            </Button>
            <ConfirmDelete
              title={`Delete ${c.name}?`}
              description="Its contacts and deals stay, but lose the link to this company."
              onConfirm={onDelete}
              disabled={remove.isPending}
            />
          </>
        }
      />

      <DetailList
        items={[
          {
            label: 'Website',
            value: c.website && (
              <a
                href={c.website}
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-4"
              >
                {c.website}
              </a>
            ),
          },
          { label: 'Industry', value: c.industry },
          {
            label: 'Location',
            value: [c.city, c.state].filter(Boolean).join(', ') || null,
          },
          { label: 'GSTIN', value: c.gstin },
          { label: 'Added', value: formatDate(c.createdAt) },
        ]}
      />

      <Section
        title="Contacts"
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={() => setDialog('contact')}
          >
            Add contact
          </Button>
        }
      >
        {contacts.isPending ? (
          <Loading />
        ) : contacts.isError ? (
          <ErrorMessage error={contacts.error} />
        ) : contacts.data.total === 0 ? (
          <Empty>No contacts at this company yet.</Empty>
        ) : (
          <ul className="divide-y rounded-lg border text-sm">
            {contacts.data.data.map((contact) => (
              <li
                key={contact.id}
                className="flex flex-wrap justify-between gap-2 p-3"
              >
                <Link
                  to={`/contacts/${contact.id}`}
                  className="font-medium hover:underline"
                >
                  {contactName(contact)}
                </Link>
                <span className="text-muted-foreground">
                  {contact.email ?? contact.phone ?? ''}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section
        title="Deals"
        actions={
          <Button size="sm" variant="outline" onClick={() => setDialog('deal')}>
            Add deal
          </Button>
        }
      >
        <DealMiniList filters={{ companyId: id }} />
      </Section>

      <FormDialog
        open={dialog === 'edit'}
        onOpenChange={close}
        title="Edit company"
      >
        <CompanyFormBody company={c} onSaved={close} />
      </FormDialog>
      <FormDialog
        open={dialog === 'contact'}
        onOpenChange={close}
        title="New contact"
      >
        <ContactFormBody defaults={{ companyId: id }} onSaved={close} />
      </FormDialog>
      <FormDialog
        open={dialog === 'deal'}
        onOpenChange={close}
        title="New deal"
      >
        <DealFormBody defaults={{ companyId: id }} onSaved={close} />
      </FormDialog>
    </div>
  );
}
