import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { z } from 'zod';
import { FormAlert } from '@/components/fields';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { applyServerErrors } from './apply-server-errors';
import { AuthCard } from './auth-card';
import { tokenErrorToMessage } from './token-errors';
import { NewPassword } from './password-rules';
import { useAcceptInvite } from './use-auth';

const AcceptForm = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(100),
  password: NewPassword,
});
type AcceptForm = z.infer<typeof AcceptForm>;

// Opened from the invitation email: /accept-invite?token=…
export function AcceptInvitePage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const accept = useAcceptInvite();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AcceptForm>({
    resolver: zodResolver(AcceptForm),
    defaultValues: { name: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await accept.mutateAsync({ token, ...values });
      navigate('/', { replace: true });
    } catch (error) {
      applyServerErrors(tokenErrorToMessage(error), setError);
    }
  });

  if (!token) {
    return (
      <AuthCard
        title="This link is incomplete"
        description="Open the invitation email again and use its link."
      >
        <Link to="/login" className="text-sm underline underline-offset-4">
          Go to sign in
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Join your team"
      description="Set up your account to accept the invitation."
    >
      <form onSubmit={onSubmit} className="grid gap-4" noValidate>
        <FormAlert message={errors.root?.message} />
        <FormField
          id="name"
          label="Your name"
          autoComplete="name"
          error={errors.name?.message}
          {...register('name')}
        />
        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Joining…' : 'Accept invitation'}
        </Button>
      </form>
    </AuthCard>
  );
}
