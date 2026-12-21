import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { api } from '@/lib/api';
import { toQuery } from '@/lib/query-string';
import type { Contact, Page } from '@/lib/types';

export type ContactInput = {
  firstName: string;
  lastName?: string;
  email?: string;
  phone?: string;
  companyId?: string | null;
};

export function useContacts(params: {
  q?: string;
  companyId?: string;
  page: number;
  pageSize?: number;
}) {
  return useQuery({
    queryKey: ['contacts', 'list', params],
    queryFn: () =>
      api.get<Page<Contact>>(
        `/contacts${toQuery({ pageSize: 20, ...params })}`,
      ),
    placeholderData: keepPreviousData,
  });
}

export function useContact(id: string) {
  return useQuery({
    queryKey: ['contacts', 'detail', id],
    queryFn: () => api.get<Contact>(`/contacts/${id}`),
  });
}

function useRefreshContacts() {
  const queryClient = useQueryClient();
  return (deletedId?: string) => {
    // Refetch lists, but not the page of an item that was just deleted (it would answer 404)
    queryClient.invalidateQueries({
      queryKey: ['contacts'],
      predicate: (q) =>
        !(
          deletedId &&
          q.queryKey[1] === 'detail' &&
          q.queryKey[2] === deletedId
        ),
    });
    queryClient.invalidateQueries({ queryKey: ['deals'] }); // deals show their contact's name
    queryClient.invalidateQueries({ queryKey: ['tasks'] });
  };
}

export function useSaveContact(id?: string) {
  const refresh = useRefreshContacts();
  return useMutation({
    mutationFn: (input: ContactInput) =>
      id
        ? api.patch<Contact>(`/contacts/${id}`, input)
        : api.post<Contact>('/contacts', input),
    onSuccess: () => refresh(),
  });
}

export function useDeleteContact() {
  const refresh = useRefreshContacts();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/contacts/${id}`),
    onSuccess: (_result, id) => refresh(id),
  });
}
