import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormAlert, SelectField } from '@/components/fields';
import { FormField } from '@/components/form-field';
import { Loading } from '@/components/status';
import { Button } from '@/components/ui/button';
import { applyServerErrors } from '@/features/auth/apply-server-errors';
import { useCompanyOptions } from '@/features/lookups';
import { blankToNull, blankToUndefined } from '@/lib/query-string';
import type { Contact } from '@/lib/types';
import { useSaveContact } from './api';

const PHONE = /^\+[1-9][0-9]{7,14}$/;

const ContactForm = z.object({
  firstName: z.string().trim().min(1, 'Enter a first name').max(100),
  lastName: z.string().max(100),
  email: z.union([
    z.literal(''),
    z.string().trim().pipe(z.email('Enter a valid email')),
  ]),
  // Spaces and dashes are allowed while typing and removed before checking
  phone: z.union([
    z.literal(''),
    z
      .string()
      .transform((v) => v.replace(/[\s-]/g, ''))
      .pipe(
        z
          .string()
          .regex(PHONE, 'Use the international format, e.g. +91 98765 43210'),
      ),
  ]),
  companyId: z.string(),
});
type ContactFormIn = z.input<typeof ContactForm>;
type ContactFormOut = z.output<typeof ContactForm>;

export function ContactFormBody({
  contact,
  defaults,
  onSaved,
}: {
  contact?: Contact;
  defaults?: { companyId?: string };
  onSaved: (contact: Contact) => void;
}) {
  const save = useSaveContact(contact?.id);
  const companies = useCompanyOptions();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormIn, unknown, ContactFormOut>({
    resolver: zodResolver(ContactForm),
    defaultValues: {
      firstName: contact?.firstName ?? '',
      lastName: contact?.lastName ?? '',
      email: contact?.email ?? '',
      phone: contact?.phone ?? '',
      companyId: contact?.companyId ?? defaults?.companyId ?? '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const saved = await save.mutateAsync({
        firstName: values.firstName,
        lastName: blankToUndefined(values.lastName),
        email: blankToUndefined(values.email),
        phone: blankToUndefined(values.phone),
        companyId: blankToNull(values.companyId),
      });
      toast.success(contact ? 'Contact updated' : 'Contact added');
      onSaved(saved);
    } catch (error) {
      applyServerErrors(error, setError);
    }
  });

  if (companies.isPending) return <Loading />;

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <FormAlert message={errors.root?.message} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="contact-first"
          label="First name"
          autoComplete="off"
          error={errors.firstName?.message}
          {...register('firstName')}
        />
        <FormField
          id="contact-last"
          label="Last name"
          autoComplete="off"
          error={errors.lastName?.message}
          {...register('lastName')}
        />
        <FormField
          id="contact-email"
          label="Email"
          type="email"
          autoComplete="off"
          error={errors.email?.message}
          {...register('email')}
        />
        <FormField
          id="contact-phone"
          label="Phone"
          type="tel"
          placeholder="+91 98765 43210"
          autoComplete="off"
          error={errors.phone?.message}
          {...register('phone')}
        />
      </div>
      <SelectField
        id="contact-company"
        label="Company"
        placeholder="None"
        options={companies.data ?? []}
        error={errors.companyId?.message}
        {...register('companyId')}
      />
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Saving…' : contact ? 'Save changes' : 'Add contact'}
      </Button>
    </form>
  );
}
