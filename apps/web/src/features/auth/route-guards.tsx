import { Navigate, Outlet, useLocation } from 'react-router';
import { useMe } from './use-auth';

function FullPageMessage({ text }: { text: string }) {
  return <div className="flex min-h-svh items-center justify-center text-muted-foreground">{text}</div>;
}

// Pages inside need a signed-in user; others are sent to /login and brought back afterwards
export function RequireAuth() {
  const { data: user, isPending, isError } = useMe();
  const location = useLocation();

  if (isPending) return <FullPageMessage text="Loading…" />;
  if (isError) return <FullPageMessage text="Cannot reach the server. Try again shortly." />;
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  return <Outlet />;
}

// Login and sign-up make no sense when already signed in
export function GuestOnly() {
  const { data: user, isPending } = useMe();
  if (isPending) return <FullPageMessage text="Loading…" />;
  if (user) return <Navigate to="/" replace />;
  return <Outlet />;
}
