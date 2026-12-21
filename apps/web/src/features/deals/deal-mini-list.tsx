import { Link } from 'react-router';
import { Empty, ErrorMessage, Loading } from '@/components/status';
import { Badge } from '@/components/ui/badge';
import { formatPaise, STAGE_LABELS } from '@/lib/format';
import { useDeals } from './api';

// Deals linked to one company or contact, on its detail page
export function DealMiniList({
  filters,
}: {
  filters: { companyId?: string; contactId?: string };
}) {
  const deals = useDeals(filters, 50);
  if (deals.isPending) return <Loading />;
  if (deals.isError) return <ErrorMessage error={deals.error} />;
  if (deals.data.total === 0) return <Empty>No deals yet.</Empty>;
  return (
    <ul className="divide-y rounded-lg border text-sm">
      {deals.data.data.map((deal) => (
        <li
          key={deal.id}
          className="flex items-center justify-between gap-3 p-3"
        >
          <Link
            to={`/deals/${deal.id}`}
            className="font-medium hover:underline"
          >
            {deal.title}
          </Link>
          <span className="flex items-center gap-2">
            {formatPaise(deal.valuePaise)}
            <Badge variant={deal.stage === 'won' ? 'default' : 'secondary'}>
              {STAGE_LABELS[deal.stage]}
            </Badge>
          </span>
        </li>
      ))}
    </ul>
  );
}
