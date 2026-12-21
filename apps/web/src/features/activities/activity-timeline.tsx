import { zodResolver } from '@hookform/resolvers/zod';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormAlert, SelectField, TextareaField } from '@/components/fields';
import { FormField } from '@/components/form-field';
import { Pagination } from '@/components/pagination';
import { Empty, ErrorMessage, Loading } from '@/components/status';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { applyServerErrors } from '@/features/auth/apply-server-errors';
import { api } from '@/lib/api';
import { formatDateTime, istInputToIso } from '@/lib/format';
import { ACTIVITY_TYPES, type Activity, type Page } from '@/lib/types';

// The history of calls, emails, meetings and notes for one contact or one deal, newest first,
// with a form on top to log a new one.

type Subject =
  | { contactId: string; dealId?: undefined }
  | { dealId: string; contactId?: undefined };

const typeLabels = {
  note: 'Note',
  call: 'Call',
  email: 'Email',
  meeting: 'Meeting',
} as const;

const ActivityForm = z.object({
  type: z.enum(ACTIVITY_TYPES),
  body: z.string().trim().min(1, 'Write what happened').max(5000),
  occurredAt: z.string(), // '' = now
});
type ActivityForm = z.infer<typeof ActivityForm>;

export function ActivityTimeline(subject: Subject) {
  const [page, setPage] = useState(1);
  const path = subject.contactId
    ? `/contacts/${subject.contactId}/activities`
    : `/deals/${subject.dealId}/activities`;
  const queryClient = useQueryClient();

  const activities = useQuery({
    queryKey: ['activities', subject, page],
    queryFn: () => api.get<Page<Activity>>(`${path}?page=${page}&pageSize=10`),
    placeholderData: keepPreviousData,
  });

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['activities'] });
  const create = useMutation({
    mutationFn: (input: { type: string; body: string; occurredAt?: string }) =>
      api.post<Activity>('/activities', { ...input, ...subject }),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/activities/${id}`),
    onSuccess: refresh,
  });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ActivityForm>({
    resolver: zodResolver(ActivityForm),
    defaultValues: { type: 'note', body: '', occurredAt: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await create.mutateAsync({
        type: values.type,
        body: values.body,
        occurredAt: values.occurredAt
          ? istInputToIso(values.occurredAt)
          : undefined,
      });
      reset();
      setPage(1);
      toast.success('Activity logged');
    } catch (error) {
      applyServerErrors(error, setError);
    }
  });

  return (
    <section aria-labelledby="timeline-title" className="grid gap-4">
      <h2 id="timeline-title" className="text-lg font-semibold">
        Activity
      </h2>

      <form
        onSubmit={onSubmit}
        className="grid gap-3 rounded-lg border p-4"
        noValidate
      >
        <FormAlert message={errors.root?.message} />
        <div className="grid gap-3 sm:grid-cols-2">
          <SelectField
            id="activity-type"
            label="Type"
            options={ACTIVITY_TYPES.map((t) => ({
              value: t,
              label: typeLabels[t],
            }))}
            {...register('type')}
          />
          <FormField
            id="activity-when"
            label="When (leave empty for now)"
            type="datetime-local"
            error={errors.occurredAt?.message}
            {...register('occurredAt')}
          />
        </div>
        <TextareaField
          id="activity-body"
          label="What happened"
          rows={3}
          error={errors.body?.message}
          {...register('body')}
        />
        <Button
          type="submit"
          className="justify-self-start"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Saving…' : 'Log activity'}
        </Button>
      </form>

      {activities.isPending ? (
        <Loading />
      ) : activities.isError ? (
        <ErrorMessage error={activities.error} />
      ) : activities.data.total === 0 ? (
        <Empty>Nothing logged yet.</Empty>
      ) : (
        <>
          <ol className="grid gap-3 border-l pl-4">
            {activities.data.data.map((activity) => (
              <li key={activity.id} className="relative grid gap-1">
                <span
                  className="absolute top-1.5 -left-[1.3rem] size-2 rounded-full bg-primary"
                  aria-hidden
                />
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="secondary">{typeLabels[activity.type]}</Badge>
                  <time dateTime={activity.occurredAt}>
                    {formatDateTime(activity.occurredAt)}
                  </time>
                  <span>· {activity.author.name}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-xs"
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(activity.id)}
                  >
                    Remove
                  </Button>
                </div>
                <p className="text-sm whitespace-pre-wrap">{activity.body}</p>
              </li>
            ))}
          </ol>
          <Pagination
            page={page}
            pageSize={activities.data.pageSize}
            total={activities.data.total}
            onPageChange={setPage}
          />
        </>
      )}
    </section>
  );
}
