'use client';

import * as React from 'react';
import { Globe, QrCode } from 'lucide-react';
import { resolveSafeBrandAccent, type TenantSummaryDto } from '@cesme/shared';
import { FigureMono, OfflineBanner, StatusBadge } from '@cesme/ui';

type Locale = 'tr' | 'en';

const COPY: Record<
  Locale,
  {
    shellBadge: string;
    heading: string;
    description: string;
    venueCodeLabel: string;
    statusLabel: string;
    statusReady: string;
    notFoundHeading: string;
    notFoundDescription: string;
  }
> = {
  tr: {
    shellBadge: 'İzole mekan kabuğu',
    heading: 'Misafir uygulaması hazır',
    description:
      'Bu adres yalnızca ilgili işletmenin izole misafir deneyimi içindir. Giriş QR, dijital menü ve canlı hesap modülleri sonraki aşamalarda bu kabuk üzerine bağlanır.',
    venueCodeLabel: 'Mekan kodu',
    statusLabel: 'Durum',
    statusReady: 'Çevrimiçi',
    notFoundHeading: 'İşletme bulunamadı',
    notFoundDescription:
      'Okutulan adres geçerli bir aktif işletme ile eşleşmedi. Kapıdaki giriş QR kodunu tekrar okutun.',
  },
  en: {
    shellBadge: 'Isolated venue shell',
    heading: 'Guest app shell is ready',
    description:
      'This route serves an isolated guest experience for this venue. Entry QR, digital menu, and live tab modules attach directly to this shell in upcoming phases.',
    venueCodeLabel: 'Venue code',
    statusLabel: 'Status',
    statusReady: 'Online',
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
        {/* Top Bar: Venue Name + Compact TR/EN Language Switcher */}
        <header className="flex h-12 items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
          <div className="min-w-0">
            <p className="truncate text-[1.125rem] font-semibold leading-[1.25] tracking-[-0.01em] text-[var(--ink-primary)]">
              {tenant?.name ?? tenantSlug}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setLocale((prev) => (prev === 'tr' ? 'en' : 'tr'))}
            aria-label="Dil değiştir"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-[0.8125rem] font-medium text-[var(--ink-primary)] transition-colors duration-150 ease-[cubic-bezier(0.2,0,0,1)] hover:bg-[var(--surface-subtle)]"
          >
            <Globe className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>{locale === 'tr' ? 'TR / EN' : 'EN / TR'}</span>
          </button>
        </header>

        {/* Main Single-Column Flow */}
        <main className="flex flex-1 flex-col justify-center py-8">
          {tenant ? (
            <section className="rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <StatusBadge tone="accent" label={t.shellBadge} showDot />
                <QrCode
                  className="h-5 w-5 text-[var(--ink-secondary)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </div>

              <h1 className="text-[1.5rem] font-semibold leading-[1.25] tracking-[-0.02em] text-[var(--ink-primary)]">
                {t.heading}
              </h1>

              <p className="mt-2 text-[0.9375rem] leading-[1.5] text-[var(--ink-secondary)]">
                {t.description}
              </p>

              <dl className="mt-6 divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)] text-[0.875rem]">
                <div className="flex h-12 items-center justify-between">
                  <dt className="text-[var(--ink-secondary)]">{t.venueCodeLabel}</dt>
                  <dd>
                    <FigureMono align="right">{tenant.shortCode}</FigureMono>
                  </dd>
                </div>
                <div className="flex h-12 items-center justify-between">
                  <dt className="text-[var(--ink-secondary)]">{t.statusLabel}</dt>
                  <dd>
                    <StatusBadge
                      tone={isOffline ? 'warn' : 'ok'}
                      label={isOffline ? 'Offline' : t.statusReady}
                      showDot
                    />
                  </dd>
                </div>
              </dl>
            </section>
          ) : (
            <section className="rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-6">
              <StatusBadge preset="debt_lock" label="404" />
              <h1 className="mt-4 text-[1.5rem] font-semibold leading-[1.25] tracking-[-0.02em] text-[var(--ink-primary)]">
                {t.notFoundHeading}
              </h1>
              <p className="mt-2 text-[0.9375rem] leading-[1.5] text-[var(--ink-secondary)]">
                {t.notFoundDescription}
              </p>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
