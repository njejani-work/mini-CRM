import { NavLink, Outlet, useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { useLogout, useMe } from '@/features/auth/use-auth';
import { cn } from '@/lib/utils';

const links = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/deals', label: 'Deals' },
  { to: '/contacts', label: 'Contacts' },
  { to: '/companies', label: 'Companies' },
  { to: '/tasks', label: 'Tasks' },
  { to: '/team', label: 'Team' },
];

// Navigation on the left (on top on phones), workspace and user at the top, the page in the middle
export function AppLayout() {
  const { data: user } = useMe();
  const logout = useLogout();
  const navigate = useNavigate();
  // The audit log is for owners and admins only, so only they see its link
  const navLinks =
    user?.role === 'owner' || user?.role === 'admin' ? [...links, { to: '/audit', label: 'Audit log' }] : links;

  async function onLogout() {
    await logout.mutateAsync();
    navigate('/login', { replace: true });
  }

  return (
    <div className="flex min-h-svh flex-col md:flex-row">
      <aside className="border-b bg-muted/40 md:w-56 md:shrink-0 md:border-r md:border-b-0">
        <div className="px-4 py-3 text-lg font-semibold">Mini CRM</div>
        <nav aria-label="Main" className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-col">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                cn('rounded-md px-3 py-2 text-sm whitespace-nowrap hover:bg-accent', isActive && 'bg-accent font-medium')
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* min-w-0: lets wide content (the deal board) scroll inside instead of squeezing the sidebar */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b px-4 py-3">
          <span className="truncate font-medium">{user?.organization.name}</span>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {user?.name} · {user?.role}
            </span>
            <Button variant="outline" size="sm" onClick={onLogout} disabled={logout.isPending}>
              Sign out
            </Button>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}