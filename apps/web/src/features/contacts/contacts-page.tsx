import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { FormDialog } from '@/components/form-dialog';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { Empty, ErrorMessage, Loading } from '@/components/status';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { contactName } from '@/lib/format';
import { useCompanyOptions } from '@/features/lookups';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { useContacts } from './api';
import { ContactFormBody } from './contact-form';

export function ContactsPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [companyId, setCompanyId] = useState('');
  const companies = useCompanyOptions();
  const q = useDebouncedValue(search.trim());
  const contacts = useContacts({ q, page, companyId: companyId || undefined });
  const navigate = useNavigate();

  return (
    <>
      <PageHeader
        title="Contacts"
        description="The people you talk to."
        actions={<Button onClick={() => setCreating(true)}>New contact</Button>}
      />
      <Input
        type="search"
        aria-label="Search contacts"
        placeholder="Search by name or email"
        className="mb-4 inline-flex max-w-sm"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
      />
      <select
        aria-label="Filter by company"
        value={companyId}
        onChange={(e) => {
          setCompanyId(e.target.value);
          setPage(1);
        }}
        className="mb-4 h-8 rounded-lg border bg-transparent px-2.5 text-sm sm:ml-2"
      >
        <option value="">All companies</option>
        {(companies.data ?? []).map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </select>

      {contacts.isPending ? (
        <Loading />
      ) : contacts.isError ? (
        <ErrorMessage error={contacts.error} />
      ) : contacts.data.total === 0 ? (
        <Empty>
          {q
            ? `No contacts match “${q}”.`
            : 'No contacts yet. Add your first one.'}
        </Empty>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Company</TableHead>
                <TableHead className="hidden sm:table-cell">Email</TableHead>
                <TableHead className="hidden md:table-cell">Phone</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {contacts.data.data.map((contact) => (
                <TableRow key={contact.id}>
                  <TableCell className="font-medium">
                    <Link
                      to={`/contacts/${contact.id}`}
                      className="hover:underline"
                    >
                      {contactName(contact)}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {contact.company ? (
                      <Link
                        to={`/companies/${contact.company.id}`}
                        className="hover:underline"
                      >
                        {contact.company.name}
                      </Link>
                    ) : (
                      '—'
                    )}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {contact.email ?? '—'}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {contact.phone ?? '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination
            page={page}
            pageSize={contacts.data.pageSize}
            total={contacts.data.total}
            onPageChange={setPage}
          />
        </>
      )}

      <FormDialog
        open={creating}
        onOpenChange={setCreating}
        title="New contact"
      >
        <ContactFormBody
          onSaved={(contact) => navigate(`/contacts/${contact.id}`)}
        />
      </FormDialog>
    </>
  );
}
