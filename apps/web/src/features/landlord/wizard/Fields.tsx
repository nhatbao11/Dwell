import { useId, cloneElement, isValidElement, type ReactNode, type ReactElement } from 'react';
import { FieldError } from '@/components/ui/FieldError';
export function Field({
  id: propId,
  label,
  required,
  hint,
  error,
  leadingIcon,
  hintIcon,
  children,
}: {
  id?: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  leadingIcon?: ReactNode;
  hintIcon?: ReactNode;
  children: ReactNode;
}) {
  const generatedId = useId();
  const id = propId || generatedId;
  const controlId = isValidElement<{ id?: string }>(children) ? children.props.id || id : id;
  const existingClassName =
    isValidElement(children) && typeof children.props === 'object' && children.props !== null
      ? (children.props as { className?: string }).className || ''
      : '';
  const control = isValidElement(children)
    ? cloneElement(
        children as ReactElement<{
          id?: string;
          className?: string;
          style?: React.CSSProperties;
          'aria-invalid'?: boolean;
          'aria-describedby'?: string;
        }>,
        {
          id: controlId,
          className: existingClassName,
          ...(leadingIcon
            ? {
                style: {
                  ...((children.props as { style?: React.CSSProperties }).style || {}),
                  paddingLeft:
                    (children.props as { style?: React.CSSProperties }).style?.paddingLeft ||
                    '38px',
                },
              }
            : {}),
          'aria-invalid': Boolean(error),
          'aria-describedby':
            [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') ||
            undefined,
        },
      )
    : children;
  return (
    <div className="min-w-0">
      <label
        htmlFor={controlId}
        className="mb-1 block text-[13.5px] font-medium text-navy sm:mb-1.5 sm:text-sm"
      >
        {label}
        {required && <span className="ml-1 text-error">*</span>}
      </label>
      {leadingIcon ? (
        <div className="relative">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
          >
            {leadingIcon}
          </span>
          {control}
        </div>
      ) : (
        control
      )}
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 flex items-start gap-1.5 text-caption text-muted">
          {hintIcon && (
            <span aria-hidden="true" className="mt-[0.3em] shrink-0">
              {hintIcon}
            </span>
          )}
          <span className="min-w-0 flex-1">{hint}</span>
        </p>
      )}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}
export function Choice({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-medium text-navy">{label}</legend>
      <div className="grid grid-cols-2 gap-1 rounded-lg sm:flex sm:flex-wrap border border-[#cbd3df] bg-white p-1">
        {options.map((option) => (
          <label
            key={option}
            className={`flex min-h-11 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-md px-3 py-2 text-center text-sm ${options.length === 3 ? 'last:col-span-2 sm:last:col-span-1' : ''} ${value === option ? 'bg-navy font-medium text-white' : 'text-muted hover:bg-surface'}`}
          >
            <input
              className="sr-only peer"
              type="radio"
              name={id}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
            />
            <span className="rounded peer-focus-visible:outline-2 peer-focus-visible:outline-gold">
              {option}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
export function FormSection({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-5 border-b border-border pb-7 last:border-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <h2 className="text-base font-semibold text-navy">{title}</h2>
        {hint && <span className="text-caption text-muted">{hint}</span>}
      </div>
      {children}
    </section>
  );
}
export function Checks({
  label,
  options,
  values,
  onChange,
}: {
  label: string;
  options: string[];
  values: string[];
  onChange: (values: string[]) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-medium text-navy">{label}</legend>
      <div className="grid gap-x-4 sm:grid-cols-2 xl:grid-cols-3">
        {options.map((option) => (
          <label key={option} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 shrink-0 accent-navy"
              checked={values.includes(option)}
              onChange={() =>
                onChange(
                  values.includes(option)
                    ? values.filter((v) => v !== option)
                    : [...values, option],
                )
              }
            />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
