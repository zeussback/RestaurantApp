'use client';

import * as React from 'react';
import * as LabelPrimitive from '@radix-ui/react-label';
import { cn } from '../lib/cn';

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  containerClassName?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      containerClassName,
      label,
      helperText,
      error,
      id,
      disabled,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;
    const errorId = `${inputId}-error`;
    const helperId = `${inputId}-helper`;

    return (
      <div className={cn('flex flex-col gap-1.5', containerClassName)}>
        {label ? (
          <LabelPrimitive.Root
            htmlFor={inputId}
            className="text-[0.875rem] font-medium leading-[1.35] text-[var(--ink-primary)]"
          >
            {label}
          </LabelPrimitive.Root>
        ) : null}

        <input
          ref={ref}
          id={inputId}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : helperText ? helperId : undefined}
          className={cn(
            'h-12 md:h-11 w-full rounded-[6px] bg-[var(--surface-card)] px-3 text-[0.9375rem] leading-[1.5] text-[var(--ink-primary)]',
            'border transition-[border-color,background-color,color] duration-150 ease-[cubic-bezier(0.2,0,0,1)]',
            'placeholder:text-[var(--ink-muted)]',
            'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-aegean)]',
            'disabled:opacity-45 disabled:cursor-not-allowed disabled:bg-[var(--surface-subtle)]',
            error
              ? 'border-[var(--signal-block)]'
              : 'border-[var(--border-strong)] hover:border-[var(--ink-secondary)]',
            className,
          )}
          {...props}
        />

        {error ? (
          <p
            id={errorId}
            role="alert"
            className="text-[0.8125rem] leading-[1.4] text-[var(--signal-block)]"
          >
            {error}
          </p>
        ) : helperText ? (
          <p
            id={helperId}
            className="text-[0.8125rem] leading-[1.4] text-[var(--ink-muted)]"
          >
            {helperText}
          </p>
        ) : null}
      </div>
    );
  },
);
Input.displayName = 'Input';
