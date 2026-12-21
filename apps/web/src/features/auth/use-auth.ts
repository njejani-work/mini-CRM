import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, setCsrfToken } from '@/lib/api';
import { meQueryKey } from '@/lib/query-client';

export type Role = 'owner' | 'admin' | 'member';
export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  organization: { id: string; name: string };
};
type AuthResponse = { user: User; csrfToken: string };

// Who is signed in? null = nobody. Runs once on page load.
export function useMe() {
  return useQuery({
    queryKey: meQueryKey,
    queryFn: async (): Promise<User | null> => {
      try {
        const res = await api.get<AuthResponse>('/auth/me');
        setCsrfToken(res.csrfToken);
        return res.user;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
    staleTime: Infinity, // only changes on login/logout
    retry: false,
  });
}

// Login and sign-up both return the user and a CSRF token: store both
function useAuthMutation<Body>(path: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Body) => api.post<AuthResponse>(path, body),
    onSuccess: (res) => {
      setCsrfToken(res.csrfToken);
      queryClient.setQueryData(meQueryKey, res.user);
    },
  });
}

export const useLogin = () => useAuthMutation<{ email: string; password: string }>('/auth/login');

export const useSignup = () =>
  useAuthMutation<{ organizationName: string; name: string; email: string; password: string }>(
    '/auth/signup',
  );

// Accepting an invitation creates the account and signs it in, like sign-up
export const useAcceptInvite = () =>
  useAuthMutation<{ token: string; name: string; password: string }>('/auth/accept-invite');

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<void>('/auth/logout'),
    onSettled: () => {
      setCsrfToken(null);
      queryClient.clear(); // drop every cached screen: the next user must not see them
      queryClient.setQueryData(meQueryKey, null);
    },
  });
}