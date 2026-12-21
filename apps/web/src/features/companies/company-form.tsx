import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormAlert } from '@/components/fields';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { applyServerErrors } from '@/features/auth/apply-server-errors';
import { blankToUndefined } from '@/lib/query-string';
import type { Company } from '@/lib/types';
import { useSaveCompany } from './api';

const GSTIN = /^[0-3][0-9][A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

// Text boxes always hold strings; blank optional fields are dropped before sending
const CompanyForm = z.object({
  name: z.string().trim().min(1, 'Enter the company name').max(100),
  website: z.union([
    z.literal(''),
    z.url('Enter a full address, e.g. https://acme.in'),
  ]),
  industry: z.string().max(100),
  gstin: z.union([
    z.literal(''),
    z.string().trim().toUpperCase().regex(GSTIN, 'Invalid GSTIN'),
  ]),
  city: z.string().max(50),
  state: z.string().max(50),
});
type CompanyForm = z.infer<typeof CompanyForm>;

export function CompanyFormBody({
  company,
  onSaved,
}: {
  company?: Company;
  onSaved: (c: Company) => void;
}) {
  const save = useSaveCompany(company?.id);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CompanyForm>({
    resolver: zodResolver(CompanyForm),
    defaultValues: {
      name: company?.name ?? '',
      website: company?.website ?? '',
      industry: company?.industry ?? '',
      gstin: company?.gstin ?? '',
      city: company?.city ?? '',
      state: company?.state ?? '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const saved = await save.mutateAsync({
        name: values.name,
        website: blankToUndefined(values.website),
        industry: blankToUndefined(values.industry),
        gstin: blankToUndefined(values.gstin),
        city: blankToUndefined(values.city),
        state: blankToUndefined(values.state),
      });
      toast.success(company ? 'Company updated' : 'Company added');
      onSaved(saved);
    } catch (error) {
      applyServerErrors(error, setError);
    }
  });

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <FormAlert message={errors.root?.message} />
      <FormField
        id="company-name"
        label="Name"
        error={errors.name?.message}
        {...register('name')}
      />
      <FormField
        id="company-website"
        label="Website"
        placeholder="https://"
        error={errors.website?.message}
        {...register('website')}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="company-industry"
          label="Industry"
          error={errors.industry?.message}
          {...register('industry')}
        />
        <FormField
          id="company-gstin"
          label="GSTIN"
          error={errors.gstin?.message}
          {...register('gstin')}
        />
        <FormField
          id="company-city"
          label="City"
          error={errors.city?.message}
          {...register('city')}
        />
        <FormField
          id="company-state"
          label="State"
          error={errors.state?.message}
          {...register('state')}
        />
      </div>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Saving…' : company ? 'Save changes' : 'Add company'}
      </Button>
    </form>
  );
}
