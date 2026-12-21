import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormAlert, SelectField } from '@/components/fields';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { applyServerErrors } from '@/features/auth/apply-server-errors';
import { useMe } from '@/features/auth/use-auth';
import { Loading } from '@/components/status';
import { ApiError } from '@/lib/api';
import {
  useCompanyOptions,
  useContactOptions,
  useMemberOptions,
} from '@/features/lookups';
import { paiseToRupeesInput, rupeesToPaise, STAGE_LABELS } from '@/lib/format';
import { blankToNull } from '@/lib/query-string';
import { DEAL_STAGES, type Deal, type DealStage } from '@/lib/types';
import { useSaveDeal } from './api';

const MAX_PAISE = 1_000_00_00_000_00; // ₹1,000 crore, same cap as the API

const DealForm = z.object({
  title: z.string().trim().min(1, 'Enter a title').max(200),
  value: z
    .string()
    .refine(
      (v) => rupeesToPaise(v) !== null,
      'Enter an amount in rupees, e.g. 250000 or 2,50,000.50',
    )
    .refine((v) => (rupeesToPaise(v) ?? 0) <= MAX_PAISE, 'Amount is too large'),
  stage: z.enum(DEAL_STAGES),
  expectedClose: z.string(), // '' or 'YYYY-MM-DD' from the date picker
  companyId: z.string(),
  contactId: z.string(),
  ownerId: z.string(),
});
type DealForm = z.infer<typeof DealForm>;

const stageOptions = DEAL_STAGES.map((s) => ({
  value: s,
  label: STAGE_LABELS[s],
}));

export function DealFormBody({
  deal,
  defaults,
  onSaved,
}: {
  deal?: Deal;
  defaults?: { stage?: DealStage; companyId?: string; contactId?: string };
  onSaved: (deal: Deal) => void;
}) {
  const { data: me } = useMe();
  const save = useSaveDeal(deal?.id);
  const companies = useCompanyOptions();
  const contacts = useContactOptions();
  const members = useMemberOptions();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DealForm>({
    resolver: zodResolver(DealForm),
    defaultValues: {
      title: deal?.title ?? '',
      value: deal ? paiseToRupeesInput(deal.valuePaise) : '',
      stage: deal?.stage ?? defaults?.stage ?? 'lead',
      expectedClose: deal?.expectedClose?.slice(0, 10) ?? '',
      companyId: deal?.companyId ?? defaults?.companyId ?? '',
      contactId: deal?.contactId ?? defaults?.contactId ?? '',
      ownerId: deal ? (deal.ownerId ?? '') : (me?.id ?? ''),
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const saved = await save.mutateAsync({
        title: values.title,
        valuePaise: rupeesToPaise(values.value) ?? 0,
        stage: values.stage,
        expectedClose: blankToNull(values.expectedClose),
        companyId: blankToNull(values.companyId),
        contactId: blankToNull(values.contactId),
        ownerId: blankToNull(values.ownerId),
      });
      toast.success(deal ? 'Deal updated' : 'Deal added');
      onSaved(saved);
    } catch (error) {
      // The API calls the amount valuePaise; show its errors under the rupee box
      if (error instanceof ApiError) {
        error.details = error.details.map((d) =>
          d.path === 'valuePaise' ? { ...d, path: 'value' } : d,
        );
      }
      applyServerErrors(error, setError);
    }
  });

  // Wait for the drop-down lists, so a saved company or contact shows as selected
  if (companies.isPending || contacts.isPending || members.isPending)
    return <Loading />;

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <FormAlert message={errors.root?.message} />
      <FormField
        id="deal-title"
        label="Title"
        error={errors.title?.message}
        {...register('title')}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="deal-value"
          label="Value (₹)"
          inputMode="decimal"
          placeholder="2,50,000"
          error={errors.value?.message}
          {...register('value')}
        />
        <SelectField
          id="deal-stage"
          label="Stage"
          options={stageOptions}
          error={errors.stage?.message}
          {...register('stage')}
        />
        <FormField
          id="deal-close"
          label="Expected close"
          type="date"
          error={errors.expectedClose?.message}
          {...register('expectedClose')}
        />
        <SelectField
          id="deal-owner"
          label="Owner"
          placeholder="Nobody"
          options={members.data ?? []}
          error={errors.ownerId?.message}
          {...register('ownerId')}
        />
        <SelectField
          id="deal-company"
          label="Company"
          placeholder="None"
          options={companies.data ?? []}
          error={errors.companyId?.message}
          {...register('companyId')}
        />
        <SelectField
          id="deal-contact"
          label="Contact"
          placeholder="None"
          options={contacts.data ?? []}
          error={errors.contactId?.message}
          {...register('contactId')}
        />
      </div>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Saving…' : deal ? 'Save changes' : 'Add deal'}
      </Button>
    </form>
  );
}
