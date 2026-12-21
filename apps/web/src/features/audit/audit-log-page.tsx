import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { Empty, ErrorMessage, Loading } from '@/components/status';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useMe } from '@/features/auth/use-auth';
import { api } from '@/lib/api';
import { formatDateTime, STAGE_LABELS } from '@/lib/format';
import { toQuery } from '@/lib/query-string';
import type { AuditEntry, Page } from '@/lib/types';

const ENTITIES = ['company', 'contact', 'deal', 'user', 'invitation'] as const;
const entityLabels: Record<string, string> = {
  company: 'Company',
  contact: 'Contact',
  deal: 'Deal',
  user: 'Member',
  invitation: 'Invitation',
};
const actionLabels: Record<string, string> = {
  create: 'Added',
  update: 'Changed',
  delete: 'Deleted',
};

// Pages that still exist can be opened from the log
const pathFor = (entry: AuditEntry) =>
  entry.action !== 'delete' &&
  ['company', 'contact', 'deal'].includes(entry.entity)
    ? `/${entry.entity === 'company' ? 'companies' : `${entry.entity}s`}/${entry.entityId}`
    : null;

// "stage: Lead → Proposal", or the names of the fields that changed
function describeChanges(entry: AuditEntry) {
  const changes = entry.changes;
  if (!changes || typeof changes !== 'object') return '';
  const stage = changes.stage as { from?: string; to?: string } | undefined;
  const parts: string[] = [];
  if (stage && typeof stage === 'object' && stage.from && stage.to) {
    const label = (s: string) =>
      STAGE_LABELS[s as keyof typeof STAGE_LABELS] ?? s;
    parts.push(`stage: ${label(stage.from)} → ${label(stage.to)}`);
  }
  const others = Object.keys(changes).filter((key) => key !== 'stage');
  if (others.length && entry.action === 'update') parts.push(others.join(', '));
  return parts.join(' · ');
}

// Who changed what and when. Owners and admins only; the API enforces the same rule.
export function AuditLogPage() {
  const { data: me } = useMe();
  const [params, setParams] = useSearchParams();
  const entity = params.get('entity') ?? '';
  const entityId = params.get('entityId') ?? undefined;
  const page = Number(params.get('page') ?? '1') || 1;
  const allowed = me?.role === 'owner' || me?.role === 'admin';

  const log = useQuery({
    queryKey: ['audit-logs', { entity, entityId, page }],
    queryFn: () =>
      api.get<Page<AuditEntry>>(
        `/audit-logs${toQuery({ entity, entityId, page, pageSize: 25 })}`,
      ),
    placeholderData: keepPreviousData,
    enabled: allowed,
  });

  // Filters live in the address bar, so a filtered view can be bookmarked or linked to
  function update(next: Record<string, string | undefined>) {
    const merged = new URLSearchParams(params);
    for (const [key, value] of Object.entries(next)) {
      if (value) merged.set(key, value);
      else merged.delete(key);
    }
    setParams(merged);
  }

  if (!allowed) {
    return (
      <>
        <PageHeader title="Audit log" />
        <Empty>Only owners and admins can see the audit log.</Empty>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Audit log"
        description="Who changed what, and when. Newest first; times in India time."
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <select
          aria-label="Show changes to"
          value={entity}
          onChange={(e) =>
            update({
              entity: e.target.value,
              entityId: undefined,
              page: undefined,
            })
          }
          className="h-8 rounded-lg border bg-transparent px-2.5 text-sm"
        >
          <option value="">Everything</option>
          {ENTITIES.map((e) => (
            <option key={e} value={e}>
              {entityLabels[e]}
            </option>
          ))}
        </select>
        {entityId && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => update({ entityId: undefined, page: undefined })}
          >
            Showing one item · show all
          </Button>
        )}
      </div>

      {log.isPending ? (
        <Loading />
      ) : log.isError ? (
        <ErrorMessage error={log.error} />
      ) : log.data.total === 0 ? (
        <Empty>No changes recorded.</Empty>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Who</TableHead>
                <TableHead>What</TableHead>
                <TableHead className="hidden md:table-cell">Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {log.data.data.map((entry) => {
                const path = pathFor(entry);
                return (
                  <TableRow key={entry.id}>
                    <TableCell className="whitespace-nowrap">
                      {formatDateTime(entry.createdAt)}
                    </TableCell>
                    <TableCell>
                      {entry.actor?.name ?? 'Removed member'}
                    </TableCell>
                    <TableCell>
                      <span className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={
                            entry.action === 'delete'
                              ? 'destructive'
                              : 'secondary'
                          }
                        >
                          {actionLabels[entry.action] ?? entry.action}
                        </Badge>
                        {path ? (
                          <Link to={path} className="hover:underline">
                            {entityLabels[entry.entity] ?? entry.entity}
                          </Link>
                        ) : (
                          (entityLabels[entry.entity] ?? entry.entity)
                        )}
                      </span>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">
                      {describeChanges(entry)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <Pagination
            page={page}
            pageSize={log.data.pageSize}
            total={log.data.total}
            onPageChange={(p) => update({ page: String(p) })}
          />
        </>
      )}
    </>
  );
}
