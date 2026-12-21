import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { api } from '@/lib/api';
import { toQuery } from '@/lib/query-string';
import type { Page, Task } from '@/lib/types';

export type TaskStatus = 'open' | 'today' | 'overdue' | 'done' | 'all';

export type TaskFilters = {
  status: TaskStatus;
  assigneeId?: string;
  contactId?: string;
  dealId?: string;
  page?: number;
};

export type TaskInput = {
  title: string;
  description?: string;
  dueAt?: string | null;
  assigneeId?: string | null;
  contactId?: string | null;
  dealId?: string | null;
};

export function useTasks(filters: TaskFilters) {
  return useQuery({
    queryKey: ['tasks', 'list', filters],
    queryFn: () =>
      api.get<Page<Task>>(`/tasks${toQuery({ pageSize: 20, ...filters })}`),
    placeholderData: keepPreviousData,
  });
}

function useRefreshTasks() {
  const queryClient = useQueryClient();
  // Returned promise: the mutation counts as pending until the lists have reloaded,
  // so a ticked box never flickers back to unticked in between
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['tasks'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }), // overdue count
    ]);
}

export function useSaveTask(id?: string) {
  const refresh = useRefreshTasks();
  return useMutation({
    mutationFn: (input: TaskInput) =>
      id
        ? api.patch<Task>(`/tasks/${id}`, input)
        : api.post<Task>('/tasks', input),
    onSuccess: () => refresh(),
  });
}

// Tick or untick: the API has separate, repeat-safe endpoints for each
export function useToggleTask() {
  const refresh = useRefreshTasks();
  return useMutation({
    mutationFn: (task: Task) =>
      api.post<Task>(
        `/tasks/${task.id}/${task.doneAt ? 'reopen' : 'complete'}`,
      ),
    onSuccess: () => refresh(),
  });
}

export function useDeleteTask() {
  const refresh = useRefreshTasks();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/tasks/${id}`),
    onSuccess: () => refresh(),
  });
}
