'use client';

import * as React from 'react';
import { AlertCircle, Delete, KeyRound } from 'lucide-react';
import { cn } from '../lib/cn';
import { Button } from './button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './dialog';

export interface PinStaffOption {
  id: string;
  fullName: string;
  roleLabel: string;
}

export interface PinPadModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  dangerAction?: boolean;
  minLength?: number;
  maxLength?: number;
  staffOptions?: PinStaffOption[];
  selectedStaffId?: string;
  onSelectStaff?: (staffId: string | undefined) => void;
  requireReason?: boolean;
  reasonOptions?: string[];
  loading?: boolean;
  error?: string | null;
  onSubmit: (payload: {
    pin: string;
    userId?: string;
    reason?: string;
  }) => void | Promise<void>;
}

const KEYPAD_ROWS: Array<Array<string>> = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['CLEAR', '0', 'BACKSPACE'],
];

export function PinPadModal({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Onayla',
  dangerAction = false,
  minLength = 4,
  maxLength = 6,
  staffOptions,
  selectedStaffId,
  onSelectStaff,
  requireReason = false,
  reasonOptions,
  loading = false,
  error,
  onSubmit,
}: PinPadModalProps) {
  const [pin, setPin] = React.useState('');
  const [reason, setReason] = React.useState('');
  const [localError, setLocalError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) {
      setPin('');
      setReason('');
      setLocalError(null);
    }
  }, [open]);

  const appendDigit = React.useCallback(
    (digit: string) => {
      setLocalError(null);
      setPin((prev) => (prev.length < maxLength ? `${prev}${digit}` : prev));
    },
    [maxLength],
  );

  const removeDigit = React.useCallback(() => {
    setLocalError(null);
    setPin((prev) => prev.slice(0, -1));
  }, []);

  const clearPin = React.useCallback(() => {
    setLocalError(null);
    setPin('');
  }, []);

  const handleConfirm = React.useCallback(async () => {
    if (pin.length < minLength) {
      setLocalError(`PIN kodu en az ${minLength} haneli olmalıdır.`);
      return;
    }
    if (requireReason && reason.trim().length < 3) {
      setLocalError('Devam etmek için bir gerekçe seçin veya yazın.');
      return;
    }
    setLocalError(null);
    await onSubmit({
      pin,
      userId: selectedStaffId,
      reason: requireReason ? reason.trim() : undefined,
    });
  }, [minLength, onSubmit, pin, reason, requireReason, selectedStaffId]);

  React.useEffect(() => {
    if (!open || loading) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (/^\d$/.test(event.key)) {
        event.preventDefault();
        appendDigit(event.key);
      } else if (event.key === 'Backspace') {
        event.preventDefault();
        removeDigit();
      } else if (event.key === 'Enter' && pin.length >= minLength) {
        event.preventDefault();
        void handleConfirm();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, loading, appendDigit, removeDigit, handleConfirm, pin.length, minLength]);

  const displayError = error ?? localError;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[420px]">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <KeyRound
              className="h-[18px] w-[18px] text-[var(--ink-primary)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <DialogTitle>{title}</DialogTitle>
          </div>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>

        <div className="mt-5 flex flex-col gap-4">
          {staffOptions && staffOptions.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <span className="text-[0.875rem] font-medium text-[var(--ink-primary)]">
                Personel seçimi (isteğe bağlı)
              </span>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {staffOptions.map((staff) => {
                  const selected = selectedStaffId === staff.id;
                  return (
                    <button
                      key={staff.id}
                      type="button"
                      onClick={() =>
                        onSelectStaff?.(selected ? undefined : staff.id)
                      }
                      className={cn(
                        'flex min-h-[44px] flex-col items-start justify-center rounded-[6px] border px-3 py-1.5 text-left',
                        'transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.2,0,0,1)]',
                        selected
                          ? 'border-[var(--accent-aegean)] bg-[var(--accent-aegean-tint)] text-[var(--accent-aegean)]'
                          : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]',
                      )}
                    >
                      <span className="text-[0.875rem] font-medium leading-[1.3]">
                        {staff.fullName}
                      </span>
                      <span className="text-[0.8125rem] text-[var(--ink-secondary)]">
                        {staff.roleLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {requireReason ? (
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="pin-pad-reason"
                className="text-[0.875rem] font-medium text-[var(--ink-primary)]"
              >
                Zorunlu gerekçe
              </label>
              {reasonOptions && reasonOptions.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {reasonOptions.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        setLocalError(null);
                        setReason(option);
                      }}
                      className={cn(
                        'min-h-[36px] rounded-[6px] border px-2.5 py-1 text-[0.8125rem] font-medium',
                        'transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.2,0,0,1)]',
                        reason === option
                          ? 'border-[var(--accent-aegean)] bg-[var(--accent-aegean-tint)] text-[var(--accent-aegean)]'
                          : 'border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]',
                      )}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              ) : null}
              <input
                id="pin-pad-reason"
                type="text"
                value={reason}
                onChange={(e) => {
                  setLocalError(null);
                  setReason(e.target.value);
                }}
                placeholder="Gerekçe yazın"
                className="h-11 w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-[0.9375rem] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
            </div>
          ) : null}

          {/* PIN Dots Indicator */}
          <div
            aria-label={`Girilen PIN uzunluğu: ${pin.length}`}
            className="flex h-14 items-center justify-center gap-3 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--surface-ground)] px-4"
          >
            {Array.from({ length: maxLength }).map((_, idx) => {
              const filled = idx < pin.length;
              const requiredSlot = idx < minLength;
              return (
                <span
                  key={idx}
                  data-filled={filled ? 'true' : 'false'}
                  className={cn(
                    'figure-mono flex h-3.5 w-3.5 items-center justify-center rounded-full border transition-colors duration-150',
                    filled
                      ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)]'
                      : requiredSlot
                        ? 'border-[var(--border-strong)] bg-[var(--surface-card)]'
                        : 'border-[var(--border-hairline)] bg-transparent',
                  )}
                />
              );
            })}
          </div>

          {displayError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[6px] border border-[#FECACA] bg-[var(--signal-block-tint)] px-3 py-2.5 text-[0.8125rem] leading-[1.4] text-[var(--signal-block)]"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>{displayError}</span>
            </div>
          ) : null}

          {/* Touch-Friendly Numeric Keypad (>= 52px keys) */}
          <div className="grid grid-cols-3 gap-2">
            {KEYPAD_ROWS.flat().map((key) => {
              if (key === 'CLEAR') {
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={loading || pin.length === 0}
                    onClick={clearPin}
                    className="flex min-h-[52px] items-center justify-center rounded-[6px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[0.875rem] font-medium text-[var(--ink-secondary)] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.2,0,0,1)] hover:text-[var(--ink-primary)] active:scale-[0.98] disabled:opacity-45"
                  >
                    Temizle
                  </button>
                );
              }
              if (key === 'BACKSPACE') {
                return (
                  <button
                    key={key}
                    type="button"
                    aria-label="Son rakamı sil"
                    disabled={loading || pin.length === 0}
                    onClick={removeDigit}
                    className="flex min-h-[52px] items-center justify-center rounded-[6px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.2,0,0,1)] hover:text-[var(--ink-primary)] active:scale-[0.98] disabled:opacity-45"
                  >
                    <Delete className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                );
              }
              return (
                <button
                  key={key}
                  type="button"
                  disabled={loading || pin.length >= maxLength}
                  onClick={() => appendDigit(key)}
                  className="figure-mono flex min-h-[52px] items-center justify-center rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface-card)] text-[1.125rem] font-medium text-[var(--ink-primary)] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.2,0,0,1)] hover:bg-[var(--surface-subtle)] active:scale-[0.98] disabled:opacity-45"
                >
                  {key}
                </button>
              );
            })}
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="secondary"
            disabled={loading}
            onClick={() => onOpenChange(false)}
          >
            Vazgeç
          </Button>
          <Button
            variant={dangerAction ? 'danger' : 'primary'}
            loading={loading}
            disabled={pin.length < minLength}
            onClick={() => void handleConfirm()}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
