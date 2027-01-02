'use client';

import * as React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Info,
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
}

const toneClasses: Record<StatusTone, string> = {
  ok: 'bg-[var(--signal-ok-tint)] text-[var(--signal-ok)]',
  warn: 'bg-[var(--signal-warn-tint)] text-[var(--signal-warn)]',
  block: 'bg-[var(--signal-block-tint)] text-[var(--signal-block)]',
  accent: 'bg-[var(--accent-aegean-tint)] text-[var(--accent-aegean)]',
  neutral: 'bg-[var(--surface-subtle)] text-[var(--ink-primary)]',
};

const DEFAULT_TONE_ICON: Record<StatusTone, () => React.ReactNode> = {
  ok: () => (
    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
  ),
  warn: () => (
    <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
  ),
  block: () => (
    <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
  ),
  accent: () => (
    <Info className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
  ),
  neutral: () => (
    <Info className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
  ),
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
  className,
  children,
  ...props
}: StatusBadgeProps) {
  const presetConfig = preset ? PRESET_MAP[preset] : undefined;
  const resolvedTone: StatusTone = tone ?? presetConfig?.tone ?? 'neutral';
  const resolvedLabel = label ?? presetConfig?.label;
  const resolvedIcon =
    icon !== undefined
      ? icon
      : presetConfig
        ? presetConfig.renderIcon()
        : DEFAULT_TONE_ICON[resolvedTone]();

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[4px] px-2 py-0.5 text-[0.8125rem] font-medium leading-[1.35] whitespace-nowrap',
        toneClasses[resolvedTone],
        className,
      )}
      {...props}
    >
      {resolvedIcon}
      <span>{children ?? resolvedLabel}</span>
    </span>
  );
}
