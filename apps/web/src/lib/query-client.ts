import { QueryCache, QueryClient } from '@tanstack/react-query';
import { ApiError } from './api';

export const meQueryKey = ['me'] as const;

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    // If any request says "not signed in", forget the user: the route guard sends them to /login
    onError: (error) => {
      if (error instanceof ApiError && error.status === 401) {
        queryClient.setQueryData(meQueryKey, null);
      }
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000, // reuse data for 30 s before refetching
      retry: (count, error) =>
        // never retry client errors (4xx); retry network/server errors twice
        !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2,
    },
  },
});