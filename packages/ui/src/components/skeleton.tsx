'use client';

import * as React from 'react';
import { cn } from '../lib/cn';

export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-busy="true"
      aria-hidden="true"
      className={cn('rounded-[6px] bg-[var(--surface-subtle)]', className)}
      {...props}
    />
  );
}

export interface TableSkeletonRowsProps {
  rows?: number;
  columns?: number;
}

export function TableSkeletonRows({
  rows = 5,
  columns = 4,
}: TableSkeletonRowsProps) {
  return (
    <div className="divide-y divide-[var(--border-hairline)] rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-card)]">
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div
          key={rowIdx}
          className="grid h-12 items-center gap-4 px-4"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: columns }).map((__, colIdx) => (
            <Skeleton
              key={colIdx}
              className={cn('h-3.5', colIdx === columns - 1 ? 'ml-auto w-20' : 'w-3/4')}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
