import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { toQuery } from '@/lib/query-string';
import type { Deal, DealStage, Page } from '@/lib/types';

export type DealInput = {
  title: string;
  valuePaise: number;
  stage?: DealStage;
  expectedClose?: string | null; // 'YYYY-MM-DD'
  companyId?: string | null;
  contactId?: string | null;
  ownerId?: string | null;
};

type DealFilters = {
  stage?: DealStage;
  companyId?: string;
  contactId?: string;
  q?: string;
  ownerId?: string;
};

export function useDeals(filters: DealFilters, pageSize = 100) {
  return useQuery({
    queryKey: ['deals', 'list', filters, pageSize],
    queryFn: () =>
      api.get<Page<Deal>>(`/deals${toQuery({ ...filters, pageSize })}`),
  });
}

export function useDeal(id: string) {
  return useQuery({
    queryKey: ['deals', 'detail', id],
    queryFn: () => api.get<Deal>(`/deals/${id}`),
  });
}

function useRefreshDeals() {
  const queryClient = useQueryClient();
  return (deletedId?: string) => {
    // Refetch lists, but not the page of an item that was just deleted (it would answer 404)
    queryClient.invalidateQueries({
      queryKey: ['deals'],
      predicate: (q) =>
        !(
          deletedId &&
          q.queryKey[1] === 'detail' &&
          q.queryKey[2] === deletedId
        ),
    });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] }); // pipeline totals change
  };
}

export function useSaveDeal(id?: string) {
  const refresh = useRefreshDeals();
  return useMutation({
    mutationFn: (input: DealInput) =>
      id
        ? api.patch<Deal>(`/deals/${id}`, input)
        : api.post<Deal>('/deals', input),
    onSuccess: () => refresh(),
  });
}

export function useDeleteDeal() {
  const refresh = useRefreshDeals();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/deals/${id}`),
    onSuccess: (_result, id) => refresh(id),
  });
}

// Board columns: one cached list per stage
export const boardKey = (stage: DealStage, ownerId?: string) =>
  ['deals', 'list', { stage, ...(ownerId && { ownerId }) }, 100] as const;

// Moving a card changes the screen at once (optimistic), then asks the API.
// If the API says no, the card jumps back and an error is shown.
export function useMoveDeal(ownerId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    // Mutations with the same scope run one after another, never side by side. Without this,
    // two quick moves race: the server may apply them out of order, leave the deal in the
    // wrong column and write the wrong "from" stage in the audit log.
    scope: { id: 'move-deal' },
    mutationFn: ({ deal, to }: { deal: Deal; to: DealStage }) =>
      api.patch<Deal>(`/deals/${deal.id}/stage`, { stage: to }),
    onMutate: async ({ deal, to }) => {
      const fromKey = boardKey(deal.stage, ownerId);
      const toKey = boardKey(to, ownerId);
      // Stop in-flight refetches from overwriting the move we are about to show
      await queryClient.cancelQueries({ queryKey: ['deals', 'list'] });
      const before = {
        from: queryClient.getQueryData<Page<Deal>>(fromKey),
        to: queryClient.getQueryData<Page<Deal>>(toKey),
      };
      if (before.from && before.to) {
        queryClient.setQueryData<Page<Deal>>(fromKey, {
          ...before.from,
          data: before.from.data.filter((d) => d.id !== deal.id),
          total: before.from.total - 1,
        });
        queryClient.setQueryData<Page<Deal>>(toKey, {
          ...before.to,
          data: [{ ...deal, stage: to }, ...before.to.data],
          total: before.to.total + 1,
        });
      }
      return { before, fromKey, toKey };
    },
    onError: (_error, _vars, context) => {
      if (context?.before.from)
        queryClient.setQueryData(context.fromKey, context.before.from);
      if (context?.before.to)
        queryClient.setQueryData(context.toKey, context.before.to);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['deals'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
