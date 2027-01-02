'use client';

import * as React from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Lock,
  LockOpen,
  Star,
} from 'lucide-react';
import { cn } from '../lib/cn';

export type StatusTone = 'ok' | 'warn' | 'block' | 'accent' | 'neutral';

export type StatusPreset =
  | 'available'
  | 'occupied'
  | 'reserved'
  | 'paid_waiting_exit'
  | 'debt_lock'
  | 'vip'
  | 'blacklist';

export interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  preset?: StatusPreset;
  tone?: StatusTone;
  label?: string;
  icon?: React.ReactNode;
  showDot?: boolean;
}

const toneClasses: Record<StatusTone, string> = {
  ok: 'bg-[var(--signal-ok-tint)] text-[var(--signal-ok)] border border-[#BBF7D0]',
  warn: 'bg-[var(--signal-warn-tint)] text-[var(--signal-warn)] border border-[#FDE68A]',
  block: 'bg-[var(--signal-block-tint)] text-[var(--signal-block)] border border-[#FECACA]',
  accent: 'bg-[var(--accent-aegean-tint)] text-[var(--accent-aegean)] border border-[#BFDBFE]',
  neutral: 'bg-[var(--surface-card)] text-[var(--ink-primary)] border border-[var(--ink-primary)]',
};

const dotClasses: Record<StatusTone, string> = {
  ok: 'bg-[var(--signal-ok)]',
  warn: 'bg-[var(--signal-warn)]',
  block: 'bg-[var(--signal-block)]',
  accent: 'bg-[var(--accent-aegean)]',
  neutral: 'bg-[var(--ink-primary)]',
};

const PRESET_MAP: Record<
  StatusPreset,
  { tone: StatusTone; label: string; renderIcon: () => React.ReactNode }
> = {
  available: {
    tone: 'ok',
    label: 'Boş',
    renderIcon: () => <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />,
  },
  occupied: {
    tone: 'warn',
    label: 'Dolu',
    renderIcon: () => <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />,
  },
  reserved: {
    tone: 'accent',
    label: 'Rezerve',
    renderIcon: () => <CalendarClock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />,
  },
  paid_waiting_exit: {
    tone: 'ok',
    label: 'Ödendi — Çıkış bekliyor',
    renderIcon: () => <LockOpen className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />,
  },
  debt_lock: {
    tone: 'block',
    label: 'Borç kilidi',
    renderIcon: () => <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />,
  },
  vip: {
    tone: 'neutral',
    label: 'VIP',
    renderIcon: () => <Star className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />,
  },
  blacklist: {
    tone: 'block',
    label: 'Kara liste',
    renderIcon: () => <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />,
  },
};

export function StatusBadge({
  preset,
  tone,
  label,
  icon,
  showDot = false,
  className,
  children,
  ...props
}: StatusBadgeProps) {
  const presetConfig = preset ? PRESET_MAP[preset] : undefined;
  const resolvedTone: StatusTone = tone ?? presetConfig?.tone ?? 'neutral';
  const resolvedLabel = label ?? presetConfig?.label;
  const resolvedIcon =
    icon !== undefined ? icon : presetConfig ? presetConfig.renderIcon() : null;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[6px] px-2 py-0.5 text-[0.8125rem] font-medium leading-[1.35] whitespace-nowrap',
        toneClasses[resolvedTone],
        className,
      )}
      {...props}
    >
      {showDot ? (
        <span
          className={cn('h-1.5 w-1.5 rounded-full shrink-0', dotClasses[resolvedTone])}
          aria-hidden="true"
        />
      ) : (
        resolvedIcon
      )}
      <span>{children ?? resolvedLabel}</span>
    </span>
  );
}
