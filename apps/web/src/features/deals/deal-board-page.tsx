import { useState, type DragEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { FormDialog } from '@/components/form-dialog';
import { PageHeader } from '@/components/page-header';
import { ErrorMessage, Loading } from '@/components/status';
import { Button } from '@/components/ui/button';
import { useMe } from '@/features/auth/use-auth';
import { ApiError } from '@/lib/api';
import {
  contactName,
  formatDay,
  formatPaise,
  STAGE_LABELS,
} from '@/lib/format';
import { DEAL_STAGES, type Deal, type DealStage } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useDeals, useMoveDeal } from './api';
import { DealFormBody } from './deal-form';

// The pipeline: one column per stage. Drag a card to move it, or use the
// "Stage" box on the card (works with a keyboard and on phones, where dragging does not).
export function DealBoardPage() {
  const { data: me } = useMe();
  const [mineOnly, setMineOnly] = useState(false);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();
  const ownerId = mineOnly ? me?.id : undefined;
  const move = useMoveDeal(ownerId);

  function moveDeal(deal: Deal, to: DealStage) {
    if (deal.stage === to) return;
    move.mutate(
      { deal, to },
      {
        onError: (error) =>
          toast.error(
            error instanceof ApiError
              ? error.message
              : 'Could not move the deal',
          ),
      },
    );
  }

  return (
    <>
      <PageHeader
        title="Deals"
        description="Drag a deal to another column to change its stage."
        actions={
          <>
            <Button
              variant="outline"
              aria-pressed={mineOnly}
              onClick={() => setMineOnly((v) => !v)}
            >
              {mineOnly ? 'Showing my deals' : 'Showing all deals'}
            </Button>
            <Button onClick={() => setCreating(true)}>New deal</Button>
          </>
        }
      />
      <div className="flex gap-4 overflow-x-auto pb-4">
        {DEAL_STAGES.map((stage) => (
          <StageColumn
            key={stage}
            stage={stage}
            ownerId={ownerId}
            onMove={moveDeal}
          />
        ))}
      </div>

      <FormDialog open={creating} onOpenChange={setCreating} title="New deal">
        <DealFormBody onSaved={(deal) => navigate(`/deals/${deal.id}`)} />
      </FormDialog>
    </>
  );
}

function StageColumn({
  stage,
  ownerId,
  onMove,
}: {
  stage: DealStage;
  ownerId?: string;
  onMove: (deal: Deal, to: DealStage) => void;
}) {
  const deals = useDeals(ownerId ? { stage, ownerId } : { stage });
  const [over, setOver] = useState(false);
  const total = deals.data?.data.reduce((sum, d) => sum + d.valuePaise, 0) ?? 0;

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setOver(false);
    const raw = event.dataTransfer.getData('application/json');
    if (raw) onMove(JSON.parse(raw) as Deal, stage);
  }

  return (
    <section
      aria-label={STAGE_LABELS[stage]}
      onDragOver={(e) => {
        e.preventDefault(); // allow dropping here
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
      className={cn(
        'flex w-72 shrink-0 flex-col gap-3 rounded-lg border bg-muted/40 p-3 transition-colors',
        over && 'border-primary bg-accent',
      )}
    >
      <header className="flex items-baseline justify-between gap-2">
        <h2 className="font-medium">
          {STAGE_LABELS[stage]}{' '}
          <span className="text-sm font-normal text-muted-foreground">
            {deals.data?.total ?? ''}
          </span>
        </h2>
        <span className="text-sm text-muted-foreground">
          {formatPaise(total)}
        </span>
      </header>

      {deals.isPending ? (
        <Loading />
      ) : deals.isError ? (
        <ErrorMessage error={deals.error} />
      ) : deals.data.data.length === 0 ? (
        <p className="py-4 text-center text-xs text-muted-foreground">
          No deals
        </p>
      ) : (
        <ul className="grid gap-2">
          {deals.data.data.map((deal) => (
            <DealCard key={deal.id} deal={deal} onMove={onMove} />
          ))}
        </ul>
      )}
    </section>
  );
}

function DealCard({
  deal,
  onMove,
}: {
  deal: Deal;
  onMove: (deal: Deal, to: DealStage) => void;
}) {
  return (
    <li
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('application/json', JSON.stringify(deal));
        e.dataTransfer.effectAllowed = 'move';
      }}
      className="grid cursor-grab gap-1 rounded-md border bg-background p-3 text-sm shadow-xs active:cursor-grabbing"
    >
      <Link to={`/deals/${deal.id}`} className="font-medium hover:underline">
        {deal.title}
      </Link>
      <span>{formatPaise(deal.valuePaise)}</span>
      <span className="text-xs text-muted-foreground">
        {[deal.company?.name, deal.contact && contactName(deal.contact)]
          .filter(Boolean)
          .join(' · ') || 'No company'}
      </span>
      {deal.expectedClose && (
        <span className="text-xs text-muted-foreground">
          Close by {formatDay(deal.expectedClose)}
        </span>
      )}
      <label className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
        Stage
        <select
          aria-label={`Stage of ${deal.title}`}
          value={deal.stage}
          onChange={(e) => onMove(deal, e.target.value as DealStage)}
          className="h-7 flex-1 rounded-md border bg-transparent px-1 text-xs"
        >
          {DEAL_STAGES.map((s) => (
            <option key={s} value={s}>
              {STAGE_LABELS[s]}
            </option>
          ))}
        </select>
      </label>
    </li>
  );
}
