'use client';

import * as React from 'react';
import { Globe } from 'lucide-react';
import { resolveSafeBrandAccent, type TenantSummaryDto } from '@cesme/shared';
import { OfflineBanner } from '@cesme/ui';

type Locale = 'tr' | 'en';

const COPY: Record<
  Locale,
  {
    switchLanguageLabel: string;
    heading: string;
    description: string;
    notFoundHeading: string;
    notFoundDescription: string;
  }
> = {
  tr: {
    switchLanguageLabel: 'Dil değiştir',
    heading: 'Hoş geldiniz',
    description:
      'Giriş işlemleriniz, dijital menü ve hesap takibiniz çok yakında burada yer alacak.',
    notFoundHeading: 'İşletme bulunamadı',
    notFoundDescription:
      'Okutulan adres geçerli bir aktif işletme ile eşleşmedi. Kapıdaki giriş QR kodunu tekrar okutun.',
  },
  en: {
    switchLanguageLabel: 'Switch language',
    heading: 'Welcome',
    description:
      'Entry check-in, digital menu, and live tab details will be available here soon.',
    notFoundHeading: 'Venue not found',
    notFoundDescription:
      'This link does not match an active venue. Please scan the venue entrance QR code again.',
  },
};

export interface CustomerTenantShellProps {
  tenantSlug: string;
  tenant: TenantSummaryDto | null;
}

export function CustomerTenantShell({
  tenantSlug,
  tenant,
}: CustomerTenantShellProps) {
  const [locale, setLocale] = React.useState<Locale>('tr');
  const [isOffline, setIsOffline] = React.useState(false);

  React.useEffect(() => {
    const syncNetwork = () => {
      setIsOffline(typeof navigator !== 'undefined' && !navigator.onLine);
    };
    syncNetwork();
    window.addEventListener('online', syncNetwork);
    window.addEventListener('offline', syncNetwork);
    return () => {
      window.removeEventListener('online', syncNetwork);
      window.removeEventListener('offline', syncNetwork);
    };
  }, []);

  const accentHex = resolveSafeBrandAccent(tenant?.brandAccentHex);
  const t = COPY[locale];

  return (
    <div
      style={{ ['--accent-aegean' as string]: accentHex }}
      className="min-h-screen bg-[var(--surface-ground)] text-[var(--ink-primary)]"
    >
      <OfflineBanner isOffline={isOffline} />

      <div className="mx-auto flex min-h-screen w-full max-w-[480px] flex-col px-4 py-5">
        {/* Top Bar: 2-line Venue Name + Compact TR/EN Language Switcher */}
        <header className="flex min-h-14 items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-[1.125rem] font-semibold leading-[1.3] tracking-[-0.01em] text-[var(--ink-primary)]">
              {tenant?.name ?? tenantSlug}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setLocale((prev) => (prev === 'tr' ? 'en' : 'tr'))}
            aria-label={t.switchLanguageLabel}
            className="inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-[0.875rem] font-medium text-[var(--ink-primary)] transition-[color,background-color,transform] duration-150 ease-[cubic-bezier(0.2,0,0,1)] hover:bg-[var(--surface-subtle)] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-aegean)]"
          >
            <Globe className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{locale === 'tr' ? 'TR / EN' : 'EN / TR'}</span>
          </button>
        </header>

        {/* Main Single-Column Guest Flow */}
        <main className="flex flex-1 flex-col justify-center py-8">
          {tenant ? (
            <section className="rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-6">
              <div className="flex flex-col gap-2">
                <h1 className="text-[1.5rem] font-semibold leading-[1.25] tracking-[-0.02em] text-[var(--ink-primary)]">
                  {t.heading}
                </h1>
                <p className="text-[0.9375rem] leading-[1.5] text-[var(--ink-secondary)]">
                  {t.description}
                </p>
              </div>
            </section>
          ) : (
            <section className="rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-6">
              <div className="flex flex-col gap-2">
                <h1 className="text-[1.5rem] font-semibold leading-[1.25] tracking-[-0.02em] text-[var(--ink-primary)]">
                  {t.notFoundHeading}
                </h1>
                <p className="text-[0.9375rem] leading-[1.5] text-[var(--ink-secondary)]">
                  {t.notFoundDescription}
                </p>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
