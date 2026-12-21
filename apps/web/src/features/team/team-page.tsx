import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { ConfirmDelete } from '@/components/confirm-delete';
import { FormAlert, SelectField } from '@/components/fields';
import { FormField } from '@/components/form-field';
import { PageHeader } from '@/components/page-header';
import { Empty, ErrorMessage, Loading } from '@/components/status';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { applyServerErrors } from '@/features/auth/apply-server-errors';
import { useMe, type Role } from '@/features/auth/use-auth';
import { useMembers } from '@/features/lookups';
import { api, ApiError } from '@/lib/api';
import { formatDate } from '@/lib/format';
import type { Invitation, Member } from '@/lib/types';

const roleLabels = {
  owner: 'Owner',
  admin: 'Admin',
  member: 'Member',
} as const;

const showError = (error: unknown) =>
  toast.error(
    error instanceof ApiError ? error.message : 'Something went wrong',
  );

// What each role may do here. The API checks the same rules; hiding buttons is only for clarity.
function permissions(myRole: Role) {
  return {
    manageInvites: myRole === 'owner' || myRole === 'admin',
    changeRoles: myRole === 'owner',
    // Owners remove anyone but themselves; admins remove members only
    canRemove: (member: Member) =>
      member.role !== 'owner' &&
      (myRole === 'owner' || (myRole === 'admin' && member.role === 'member')),
  };
}

export function TeamPage() {
  const { data: me } = useMe();
  const members = useMembers();
  const can = permissions(me?.role ?? 'member');

  return (
    <div className="grid gap-8">
      <PageHeader title="Team" description="Everyone in this workspace." />
      {members.isPending ? (
        <Loading />
      ) : members.isError ? (
        <ErrorMessage error={members.error} />
      ) : (
        <MembersTable members={members.data} meId={me?.id} can={can} />
      )}
      {can.manageInvites && (
        <Invitations canInviteAdmins={me?.role === 'owner'} />
      )}
    </div>
  );
}

function MembersTable({
  members,
  meId,
  can,
}: {
  members: Member[];
  meId?: string;
  can: ReturnType<typeof permissions>;
}) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['team'] });
  const changeRole = useMutation({
    mutationFn: ({ id, role }: { id: string; role: 'admin' | 'member' }) =>
      api.patch<Member>(`/team/${id}/role`, { role }),
    onSuccess: () => {
      toast.success('Role changed');
      refresh();
    },
    onError: showError,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/team/${id}`),
    onSuccess: () => {
      toast.success('Member removed');
      refresh();
    },
    onError: showError,
  });

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead className="hidden sm:table-cell">Email</TableHead>
          <TableHead>Role</TableHead>
          <TableHead className="hidden md:table-cell">Joined</TableHead>
          <TableHead>
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {members.map((member) => {
          const isMe = member.id === meId;
          return (
            <TableRow key={member.id}>
              <TableCell className="font-medium">
                {member.name}{' '}
                {isMe && <span className="text-muted-foreground">(you)</span>}
              </TableCell>
              <TableCell className="hidden sm:table-cell">
                {member.email}
              </TableCell>
              <TableCell>
                {can.changeRoles && member.role !== 'owner' ? (
                  <select
                    aria-label={`Role of ${member.name}`}
                    value={member.role}
                    disabled={changeRole.isPending}
                    onChange={(e) =>
                      changeRole.mutate({
                        id: member.id,
                        role: e.target.value as 'admin' | 'member',
                      })
                    }
                    className="h-8 rounded-md border bg-transparent px-2 text-sm"
                  >
                    <option value="admin">Admin</option>
                    <option value="member">Member</option>
                  </select>
                ) : (
                  <Badge
                    variant={member.role === 'owner' ? 'default' : 'secondary'}
                  >
                    {roleLabels[member.role]}
                  </Badge>
                )}
              </TableCell>
              <TableCell className="hidden md:table-cell">
                {formatDate(member.createdAt)}
              </TableCell>
              <TableCell className="text-right">
                {!isMe && can.canRemove(member) && (
                  <ConfirmDelete
                    label="Remove"
                    title={`Remove ${member.name}?`}
                    description="They are signed out at once and can no longer open this workspace. Their deals, contacts and notes stay."
                    onConfirm={() => remove.mutate(member.id)}
                    disabled={remove.isPending}
                  />
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

const InviteForm = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Enter an email')
    .pipe(z.email('Enter a valid email')),
  role: z.enum(['admin', 'member']),
});
type InviteForm = z.infer<typeof InviteForm>;

function Invitations({ canInviteAdmins }: { canInviteAdmins: boolean }) {
  const queryClient = useQueryClient();
  const invitations = useQuery({
    queryKey: ['invitations'],
    queryFn: () => api.get<{ data: Invitation[] }>('/invitations'),
    select: (res) => res.data,
  });
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['invitations'] });
  const invite = useMutation({
    mutationFn: (input: InviteForm) =>
      api.post<Invitation>('/invitations', input),
    onSuccess: refresh,
  });
  const revoke = useMutation({
    mutationFn: (id: string) => api.delete(`/invitations/${id}`),
    onSuccess: () => {
      toast.success('Invitation cancelled');
      refresh();
    },
    onError: showError,
  });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<InviteForm>({
    resolver: zodResolver(InviteForm),
    defaultValues: { email: '', role: 'member' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await invite.mutateAsync(values);
      toast.success(`Invitation sent to ${values.email}`);
      reset();
    } catch (error) {
      applyServerErrors(error, setError);
    }
  });

  const roleOptions = canInviteAdmins
    ? [
        { value: 'member', label: 'Member' },
        { value: 'admin', label: 'Admin' },
      ]
    : [{ value: 'member', label: 'Member' }];

  return (
    <section className="grid gap-4">
      <h2 className="text-lg font-semibold">Invitations</h2>
      <form
        onSubmit={onSubmit}
        className="grid gap-3 rounded-lg border p-4 sm:grid-cols-[1fr_10rem_auto] sm:items-end"
        noValidate
      >
        <div className="sm:col-span-3">
          <FormAlert message={errors.root?.message} />
        </div>
        <FormField
          id="invite-email"
          label="Email"
          type="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <SelectField
          id="invite-role"
          label="Role"
          options={roleOptions}
          error={errors.role?.message}
          {...register('role')}
        />
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Sending…' : 'Send invitation'}
        </Button>
      </form>
      <p className="text-xs text-muted-foreground">
        The invited person gets an email with a link that works for 7 days. In
        development the link is printed in the API terminal instead.
      </p>

      {invitations.isPending ? (
        <Loading />
      ) : invitations.isError ? (
        <ErrorMessage error={invitations.error} />
      ) : invitations.data.length === 0 ? (
        <Empty>No pending invitations.</Empty>
      ) : (
        <ul className="divide-y rounded-lg border text-sm">
          {invitations.data.map((inv) => (
            <li
              key={inv.id}
              className="flex flex-wrap items-center justify-between gap-3 p-3"
            >
              <span className="grid gap-0.5">
                <span className="font-medium">{inv.email}</span>
                <span className="text-xs text-muted-foreground">
                  {roleLabels[inv.role]} · invited by {inv.invitedBy.name} ·
                  expires {formatDate(inv.expiresAt)}
                </span>
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={revoke.isPending}
                onClick={() => revoke.mutate(inv.id)}
              >
                Cancel invitation
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
