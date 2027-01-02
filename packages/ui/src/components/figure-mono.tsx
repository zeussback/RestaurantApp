'use client';

import * as React from 'react';
import { cn } from '../lib/cn';

export interface FigureMonoProps extends React.HTMLAttributes<HTMLSpanElement> {
  size?: 'sm' | 'md' | 'lg';
  align?: 'left' | 'right';
}

const sizeClasses: Record<NonNullable<FigureMonoProps['size']>, string> = {
  sm: 'text-[0.8125rem] font-medium leading-[1.3]',
  md: 'text-[0.9375rem] font-medium leading-[1.3]',
  lg: 'text-[1.5rem] font-semibold leading-[1.2] tracking-[-0.02em]',
};

export function FigureMono({
  size = 'md',
  align = 'left',
  className,
  ...props
}: FigureMonoProps) {
  return (
    <span
      className={cn(
        'figure-mono inline-block',
        sizeClasses[size],
        align === 'right' ? 'text-right' : 'text-left',
        className,
      )}
      {...props}
    />
  );
}
