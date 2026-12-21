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
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { useCompanies } from './api';
import { CompanyFormBody } from './company-form';

export function CompaniesPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const q = useDebouncedValue(search.trim());
  const companies = useCompanies({ q, page });
  const navigate = useNavigate();

  return (
    <>
      <PageHeader
        title="Companies"
        description="The businesses you sell to."
        actions={<Button onClick={() => setCreating(true)}>New company</Button>}
      />

      <Input
        type="search"
        aria-label="Search companies"
        placeholder="Search by name"
        className="mb-4 max-w-sm"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
      />

      {companies.isPending ? (
        <Loading />
      ) : companies.isError ? (
        <ErrorMessage error={companies.error} />
      ) : companies.data.total === 0 ? (
        <Empty>
          {q
            ? `No companies match “${q}”.`
            : 'No companies yet. Add your first one.'}
        </Empty>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Industry</TableHead>
                <TableHead className="hidden sm:table-cell">Location</TableHead>
                <TableHead className="hidden md:table-cell">GSTIN</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {companies.data.data.map((company) => (
                <TableRow key={company.id}>
                  <TableCell className="font-medium">
                    <Link
                      to={`/companies/${company.id}`}
                      className="hover:underline"
                    >
                      {company.name}
                    </Link>
                  </TableCell>
                  <TableCell>{company.industry ?? '—'}</TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {[company.city, company.state].filter(Boolean).join(', ') ||
                      '—'}
                  </TableCell>
                  <TableCell className="hidden font-mono text-xs md:table-cell">
                    {company.gstin ?? '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination
            page={page}
            pageSize={companies.data.pageSize}
            total={companies.data.total}
            onPageChange={setPage}
          />
        </>
      )}

      <FormDialog
        open={creating}
        onOpenChange={setCreating}
        title="New company"
      >
        <CompanyFormBody
          onSaved={(company) => navigate(`/companies/${company.id}`)}
        />
      </FormDialog>
    </>
  );
}
