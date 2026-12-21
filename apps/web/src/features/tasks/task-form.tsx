import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormAlert, SelectField, TextareaField } from '@/components/fields';
import { FormField } from '@/components/form-field';
import { Loading } from '@/components/status';
import { Button } from '@/components/ui/button';
import { applyServerErrors } from '@/features/auth/apply-server-errors';
import { useMe } from '@/features/auth/use-auth';
import {
  useContactOptions,
  useDealOptions,
  useMemberOptions,
} from '@/features/lookups';
import { isoToIstInput, istInputToIso } from '@/lib/format';
import { blankToNull, blankToUndefined } from '@/lib/query-string';
import type { Task } from '@/lib/types';
import { useSaveTask } from './api';

const TaskForm = z.object({
  title: z.string().trim().min(1, 'Enter what needs doing').max(200),
  description: z.string().max(5000),
  dueAt: z.string(), // '' or '2026-12-21T15:30' (India time)
  assigneeId: z.string(),
  contactId: z.string(),
  dealId: z.string(),
});
type TaskForm = z.infer<typeof TaskForm>;

export function TaskFormBody({
  task,
  defaults,
  onSaved,
}: {
  task?: Task;
  defaults?: { contactId?: string; dealId?: string };
  onSaved: () => void;
}) {
  const { data: me } = useMe();
  const save = useSaveTask(task?.id);
  const members = useMemberOptions();
  const contacts = useContactOptions();
  const deals = useDealOptions();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TaskForm>({
    resolver: zodResolver(TaskForm),
    defaultValues: {
      title: task?.title ?? '',
      description: task?.description ?? '',
      dueAt: task?.dueAt ? isoToIstInput(task.dueAt) : '',
      assigneeId: task ? (task.assigneeId ?? '') : (me?.id ?? ''),
      contactId: task?.contactId ?? defaults?.contactId ?? '',
      dealId: task?.dealId ?? defaults?.dealId ?? '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        title: values.title,
        description: blankToUndefined(values.description),
        dueAt: values.dueAt ? istInputToIso(values.dueAt) : null,
        assigneeId: blankToNull(values.assigneeId),
        contactId: blankToNull(values.contactId),
        dealId: blankToNull(values.dealId),
      });
      toast.success(task ? 'Task updated' : 'Task added');
      onSaved();
    } catch (error) {
      applyServerErrors(error, setError);
    }
  });

  if (members.isPending || contacts.isPending || deals.isPending)
    return <Loading />;

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <FormAlert message={errors.root?.message} />
      <FormField
        id="task-title"
        label="Task"
        error={errors.title?.message}
        {...register('title')}
      />
      <TextareaField
        id="task-description"
        label="Details"
        rows={3}
        error={errors.description?.message}
        {...register('description')}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="task-due"
          label="Due (India time)"
          type="datetime-local"
          error={errors.dueAt?.message}
          {...register('dueAt')}
        />
        <SelectField
          id="task-assignee"
          label="Assigned to"
          placeholder="Nobody"
          options={members.data ?? []}
          error={errors.assigneeId?.message}
          {...register('assigneeId')}
        />
        <SelectField
          id="task-contact"
          label="Contact"
          placeholder="None"
          options={contacts.data ?? []}
          error={errors.contactId?.message}
          {...register('contactId')}
        />
        <SelectField
          id="task-deal"
          label="Deal"
          placeholder="None"
          options={deals.data ?? []}
          error={errors.dealId?.message}
          {...register('dealId')}
        />
      </div>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Saving…' : task ? 'Save changes' : 'Add task'}
      </Button>
    </form>
  );
}
