'use client';

import * as React from 'react';
import { WifiOff } from 'lucide-react';
import { cn } from '../lib/cn';

export interface OfflineBannerProps extends React.HTMLAttributes<HTMLDivElement> {
  isOffline: boolean;
  pendingCount?: number;
}

export function OfflineBanner({
  isOffline,
  pendingCount = 0,
  className,
  ...props
}: OfflineBannerProps) {
  if (!isOffline) {
    return null;
  }

  const text =
    pendingCount > 0
      ? `Bağlantı koptu · ${pendingCount} işlem kuyrukta bekliyor`
      : 'Bağlantı koptu · İşlemler kuyruğa alınıyor';

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex items-center justify-center gap-2 border-b border-[#FDE68A] bg-[var(--signal-warn-tint)] px-4 py-2 text-[0.875rem] font-medium text-[var(--signal-warn)]',
        className,
      )}
      {...props}
    >
      <WifiOff className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span className="figure-mono font-sans">{text}</span>
    </div>
  );
}
