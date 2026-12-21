import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { api } from '@/lib/api';
import { toQuery } from '@/lib/query-string';
import type { Company, Page } from '@/lib/types';

export type CompanyInput = {
  name: string;
  website?: string;
  industry?: string;
  gstin?: string;
  city?: string;
  state?: string;
};

export function useCompanies(params: { q?: string; page: number }) {
  return useQuery({
    queryKey: ['companies', 'list', params],
    queryFn: () =>
      api.get<Page<Company>>(
        `/companies${toQuery({ ...params, pageSize: 20 })}`,
      ),
    placeholderData: keepPreviousData, // keep the old rows on screen while the next page loads
  });
}

export function useCompany(id: string) {
  return useQuery({
    queryKey: ['companies', 'detail', id],
    queryFn: () => api.get<Company>(`/companies/${id}`),
  });
}

// After any change, every cached list that could show companies is refetched
function useRefreshCompanies() {
  const queryClient = useQueryClient();
  return (deletedId?: string) => {
    // Refetch lists, but not the page of an item that was just deleted (it would answer 404)
    queryClient.invalidateQueries({
      queryKey: ['companies'],
      predicate: (q) =>
        !(
          deletedId &&
          q.queryKey[1] === 'detail' &&
          q.queryKey[2] === deletedId
        ),
    });
    queryClient.invalidateQueries({ queryKey: ['contacts'] }); // contacts show their company's name
    queryClient.invalidateQueries({ queryKey: ['deals'] });
  };
}

export function useSaveCompany(id?: string) {
  const refresh = useRefreshCompanies();
  return useMutation({
    mutationFn: (input: CompanyInput) =>
      id
        ? api.patch<Company>(`/companies/${id}`, input)
        : api.post<Company>('/companies', input),
    onSuccess: () => refresh(),
  });
}

export function useDeleteCompany() {
  const refresh = useRefreshCompanies();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/companies/${id}`),
    onSuccess: (_result, id) => refresh(id),
  });
}
