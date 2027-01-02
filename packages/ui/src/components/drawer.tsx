'use client';

import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '../lib/cn';

export const Drawer = DialogPrimitive.Root;
export const DrawerTrigger = DialogPrimitive.Trigger;
export const DrawerClose = DialogPrimitive.Close;

export interface DrawerContentProps
  extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  side?: 'right' | 'bottom';
}

export const DrawerContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  DrawerContentProps
>(({ className, children, side = 'right', ...props }, ref) => (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay
      className="fixed inset-0 z-50 bg-[var(--overlay-scrim)] transition-opacity duration-150 ease-[cubic-bezier(0.2,0,0,1)]"
    />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        'fixed z-50 flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)] border-[var(--border-strong)]',
        'shadow-[0_8px_24px_rgba(24,24,27,0.08)] focus:outline-none',
        'transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)]',
        side === 'right'
          ? 'inset-y-0 right-0 h-full w-full max-w-[440px] border-l md:rounded-l-[14px]'
          : 'inset-x-0 bottom-0 max-h-[85vh] w-full rounded-t-[14px] border-t',
        className,
      )}
      {...props}
    >
      {children}
      <DialogPrimitive.Close
        aria-label="Kapat"
        className={cn(
          'absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-[6px]',
          'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]',
          'transition-colors duration-150 ease-[cubic-bezier(0.2,0,0,1)]',
        )}
      >
        <X className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
));
DrawerContent.displayName = 'DrawerContent';

export function DrawerHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'flex flex-col gap-1 border-b border-[var(--border-hairline)] px-6 py-4 pr-14',
        className,
      )}
      {...props}
    />
  );
}

export const DrawerTitle = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      'text-[1.125rem] font-semibold leading-[1.3] tracking-[-0.01em] text-[var(--ink-primary)]',
      className,
    )}
    {...props}
  />
));
DrawerTitle.displayName = 'DrawerTitle';

export const DrawerDescription = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn('text-[0.875rem] leading-[1.4] text-[var(--ink-secondary)]', className)}
    {...props}
  />
));
DrawerDescription.displayName = 'DrawerDescription';

export function DrawerBody({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex-1 overflow-y-auto px-6 py-5', className)} {...props} />;
}

export function DrawerFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'flex items-center justify-end gap-2 border-t border-[var(--border-hairline)] px-6 py-4',
        className,
      )}
      {...props}
    />
  );
}
