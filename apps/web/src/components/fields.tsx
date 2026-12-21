import type { ComponentProps, ReactNode } from 'react';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

// Same look and error handling as FormField, for a drop-down and a multi-line box.
// `register('field')` can be spread onto both: React 19 passes its ref through as a prop.

type FieldShell = {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
};

function Shell({
  id,
  label,
  error,
  hint,
  children,
}: FieldShell & { children: ReactNode }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && !error && (
        <p className="text-xs text-muted-foreground">{hint}</p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

const boxClass =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm dark:bg-input/30';

export type Option = { value: string; label: string };

export function SelectField({
  id,
  label,
  error,
  hint,
  options,
  placeholder,
  className,
  ...selectProps
}: FieldShell & {
  options: Option[];
  placeholder?: string;
} & ComponentProps<'select'>) {
  return (
    <Shell id={id} label={label} error={error} hint={hint}>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(boxClass, className)}
        {...selectProps}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Shell>
  );
}

export function TextareaField({
  id,
  label,
  error,
  hint,
  ...textareaProps
}: FieldShell & ComponentProps<typeof Textarea>) {
  return (
    <Shell id={id} label={label} error={error} hint={hint}>
      <Textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...textareaProps}
      />
    </Shell>
  );
}

// The red message at the top of a form for errors that belong to no single field
export function FormAlert({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
    >
      {message}
    </p>
  );
}
