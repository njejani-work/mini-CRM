import { useQuery } from '@tanstack/react-query';
import type { Option } from '@/components/fields';
import { api } from '@/lib/api';
import { contactName } from '@/lib/format';
import type { Company, Contact, Deal, Member, Page } from '@/lib/types';

// Lists for the drop-downs in forms (pick a company, a contact, an owner).
// The API returns at most 100 per page; enough for a small team. A search box replaces these later.

export function useCompanyOptions() {
  return useQuery({
    queryKey: ['companies', 'options'],
    queryFn: () => api.get<Page<Company>>('/companies?pageSize=100&sort=name'),
    select: (page): Option[] =>
      page.data.map((c) => ({ value: c.id, label: c.name })),
  });
}

export function useContactOptions() {
  return useQuery({
    queryKey: ['contacts', 'options'],
    queryFn: () =>
      api.get<Page<Contact>>('/contacts?pageSize=100&sort=firstName'),
    select: (page): Option[] =>
      page.data.map((c) => ({ value: c.id, label: contactName(c) })),
  });
}

export function useDealOptions() {
  return useQuery({
    queryKey: ['deals', 'options'],
    queryFn: () =>
      api.get<Page<Deal>>('/deals?pageSize=100&sort=title&order=asc'),
    select: (page): Option[] =>
      page.data.map((d) => ({ value: d.id, label: d.title })),
  });
}

// Everyone in the workspace; the Team page uses the same query
export function useMembers() {
  return useQuery({
    queryKey: ['team'],
    queryFn: () => api.get<{ data: Member[] }>('/team'),
    select: (res) => res.data,
  });
}

export function useMemberOptions() {
  const members = useMembers();
  return {
    ...members,
    data: members.data?.map((m): Option => ({ value: m.id, label: m.name })),
  };
}
