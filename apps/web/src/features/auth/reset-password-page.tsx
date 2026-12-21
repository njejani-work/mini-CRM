import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormAlert } from '@/components/fields';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { applyServerErrors } from './apply-server-errors';
import { AuthCard } from './auth-card';
import { tokenErrorToMessage } from './token-errors';
import { NewPassword } from './password-rules';

const ResetForm = z
  .object({ password: NewPassword, confirm: z.string() })
  .refine((v) => v.password === v.confirm, {
    message: 'The passwords do not match',
    path: ['confirm'],
  });
type ResetForm = z.infer<typeof ResetForm>;

// Opened from the emailed link: /reset-password?token=…
export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const navigate = useNavigate();
  const reset = useMutation({
    mutationFn: (password: string) =>
      api.post<void>('/auth/reset-password', { token, password }),
  });
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetForm>({
    resolver: zodResolver(ResetForm),
    defaultValues: { password: '', confirm: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await reset.mutateAsync(values.password);
      toast.success('Password changed. Sign in with the new one.');
      navigate('/login', { replace: true });
    } catch (error) {
      applyServerErrors(tokenErrorToMessage(error), setError);
    }
  });

  if (!token) return <BadLink />;

  return (
    <AuthCard
      title="Choose a new password"
      description="Every device signed in to your account will be signed out."
    >
      <form onSubmit={onSubmit} className="grid gap-4" noValidate>
        <FormAlert message={errors.root?.message} />
        <FormField
          id="password"
          label="New password"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <FormField
          id="confirm"
          label="Repeat the new password"
          type="password"
          autoComplete="new-password"
          error={errors.confirm?.message}
          {...register('confirm')}
        />
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : 'Set new password'}
        </Button>
      </form>
    </AuthCard>
  );
}

function BadLink() {
  return (
    <AuthCard
      title="This link is incomplete"
      description="Open the link from the email again, or ask for a new one."
    >
      <Link
        to="/forgot-password"
        className="text-sm underline underline-offset-4"
      >
        Send a new reset link
      </Link>
    </AuthCard>
  );
}
