import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { z } from 'zod';
import { FormAlert } from '@/components/fields';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { applyServerErrors } from './apply-server-errors';
import { AuthCard } from './auth-card';

const ForgotForm = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Enter your email')
    .pipe(z.email('Enter a valid email')),
});
type ForgotForm = z.infer<typeof ForgotForm>;

export function ForgotPasswordPage() {
  const send = useMutation({
    mutationFn: (body: ForgotForm) =>
      api.post<void>('/auth/forgot-password', body),
  });
  const {
    register,
    handleSubmit,
    setError,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<ForgotForm>({
    resolver: zodResolver(ForgotForm),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await send.mutateAsync(values);
    } catch (error) {
      applyServerErrors(error, setError);
    }
  });

  // The API answers the same whether or not the email has an account,
  // so this page cannot be used to find out who uses Mini CRM
  if (send.isSuccess) {
    return (
      <AuthCard
        title="Check your email"
        description={`If ${getValues('email')} has an account, a reset link is on its way.`}
      >
        <p className="grid gap-4 text-sm text-muted-foreground">
          The link works for one hour.
          <Link to="/login" className="underline underline-offset-4">
            Back to sign in
          </Link>
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Reset your password"
      description="We'll email you a link to choose a new one."
    >
      <form onSubmit={onSubmit} className="grid gap-4" noValidate>
        <FormAlert message={errors.root?.message} />
        <FormField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Sending…' : 'Send reset link'}
        </Button>
        <Link
          to="/login"
          className="text-center text-sm underline underline-offset-4"
        >
          Back to sign in
        </Link>
      </form>
    </AuthCard>
  );
}
