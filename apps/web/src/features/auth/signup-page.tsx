import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { applyServerErrors } from './apply-server-errors';
import { AuthCard } from './auth-card';
import { useSignup } from './use-auth';

const SignupForm = z.object({
  organizationName: z.string().trim().min(1, 'Enter your company name').max(100),
  name: z.string().trim().min(1, 'Enter your name').max(100),
  email: z.string().trim().min(1, 'Enter your email').pipe(z.email('Enter a valid email')),
  password: z.string().min(10, 'Use at least 10 characters').max(128),
});
type SignupForm = z.infer<typeof SignupForm>;

export function SignupPage() {
  const signup = useSignup();
  const navigate = useNavigate();
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } =
    useForm<SignupForm>({
      resolver: zodResolver(SignupForm),
      defaultValues: { organizationName: '', name: '', email: '', password: '' },
    });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await signup.mutateAsync(values);
      navigate('/', { replace: true });
    } catch (error) {
      applyServerErrors(error, setError);
    }
  });

  return (
    <AuthCard title="Create your workspace" description="Start using Mini CRM with your team">
      <form onSubmit={onSubmit} className="grid gap-4" noValidate>
        {errors.root && (
          <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {errors.root.message}
          </p>
        )}
        <FormField id="organizationName" label="Company name" autoComplete="organization" error={errors.organizationName?.message} {...register('organizationName')} />
        <FormField id="name" label="Your name" autoComplete="name" error={errors.name?.message} {...register('name')} />
        <FormField id="email" label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <FormField id="password" label="Password" type="password" autoComplete="new-password" error={errors.password?.message} {...register('password')} />
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creating workspace…' : 'Create workspace'}
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link to="/login" className="underline underline-offset-4">Sign in</Link>
        </p>
      </form>
    </AuthCard>
  );
}