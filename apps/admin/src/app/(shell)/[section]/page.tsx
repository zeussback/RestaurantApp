'use client';

import * as React from 'react';
import { useParams } from 'next/navigation';
import { CheckCircle2, KeyRound, Server } from 'lucide-react';
import type { HealthCheckResponseDto, SystemTimeResponseDto } from '@cesme/shared';
import {
  Button,
  DESKTOP_NAV_GROUPS,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  FigureMono,
  PinPadModal,
  StatusBadge,
} from '@cesme/ui';
import { ROLE_LABELS_TR, useAuth } from '@/components/auth-provider';
import { ApiClientError, adminApi } from '@/lib/api-client';

const MODULE_META: Record<string, { label: string; group: string }> = Object.fromEntries(
  DESKTOP_NAV_GROUPS.flatMap((group) =>
    group.items.map((item) => [item.id, { label: item.label, group: group.label }]),
  ),
);

export default function FoundationSectionPage() {
  const params = useParams<{ section: string }>();
  const sectionId = params.section ?? 'check-in';
  const meta = MODULE_META[sectionId] ?? {
    label: 'Operasyon',
    group: 'Canlı Operasyon',
  };

  const { session, accessToken } = useAuth();
  const [health, setHealth] = React.useState<HealthCheckResponseDto | null>(null);
  const [serverTime, setServerTime] = React.useState<SystemTimeResponseDto | null>(null);
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  const [managerPinOpen, setManagerPinOpen] = React.useState(false);
  const [managerPinError, setManagerPinError] = React.useState<string | null>(null);
  const [managerPinLoading, setManagerPinLoading] = React.useState(false);
  const [managerVerifiedBy, setManagerVerifiedBy] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    void Promise.all([
      adminApi.health().catch(() => null),
      adminApi.systemTime().catch(() => null),
    ]).then(([healthRes, timeRes]) => {
      if (!active) {
        return;
      }
      setHealth(healthRes);
      setServerTime(timeRes);
    });
    return () => {
      active = false;
    };
  }, [sectionId]);

  const handleVerifyManagerPin = async (payload: {
    pin: string;
    reason?: string;
  }) => {
    if (!accessToken) {
      return;
    }
    setManagerPinError(null);
    setManagerPinLoading(true);
    try {
      const res = await adminApi.verifyManagerPin(accessToken, {
        pin: payload.pin,
        reason: payload.reason,
        action: 'FOUNDATION_PIN_CHECK',
      });
      setManagerVerifiedBy(res.manager.fullName);
      setManagerPinOpen(false);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setManagerPinError(error.message);
      } else {
        setManagerPinError('Yönetici PIN doğrulanamadı.');
      }
    } finally {
      setManagerPinLoading(false);
    }
  };

  if (!session) {
    return null;
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Section Overview Panel (Level 1 Flat Surface, No Nested Cards) */}
      <section className="rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <span className="text-[0.8125rem] text-[var(--ink-muted)]">
              {meta.group}
            </span>
            <h2 className="text-[1.125rem] font-semibold leading-[1.3] tracking-[-0.01em] text-[var(--ink-primary)]">
              {meta.label} modül kabuğu hazır
            </h2>
            <p className="max-w-[65ch] text-[0.9375rem] leading-[1.5] text-[var(--ink-secondary)]">
              Bu ekran 00-foundation temel omurgası üzerinde oturuyor. Çoklu kiracı
              RLS izolasyonu, rol/yetki korumaları ve hızlı PIN geçişi aktif durumda.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
              <Server className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Sistem özeti</span>
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setManagerPinError(null);
                setManagerPinOpen(true);
              }}
            >
              <KeyRound className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Yönetici PIN doğrula</span>
            </Button>
          </div>
        </div>

        {managerVerifiedBy ? (
          <div className="mt-4 flex items-center gap-2 rounded-[6px] border border-[#BBF7D0] bg-[var(--signal-ok-tint)] px-3 py-2 text-[0.875rem] font-medium text-[var(--signal-ok)]">
            <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Yönetici PIN doğrulandı: {managerVerifiedBy}</span>
          </div>
        ) : null}
      </section>

      {/* Active Session & Health Table (48px rows, right-aligned IBM Plex Mono values) */}
      <section className="overflow-hidden rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-card)]">
        <div className="border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-5 py-3 text-[0.875rem] font-medium text-[var(--ink-primary)]">
          Aktif oturum ve servis durumu
        </div>

        <div className="divide-y divide-[var(--border-hairline)]">
          <div className="flex min-h-[48px] items-center justify-between gap-4 px-5 py-2">
            <span className="text-[0.875rem] text-[var(--ink-secondary)]">
              İşletme / Şube
            </span>
            <span className="text-right text-[0.9375rem] font-medium text-[var(--ink-primary)]">
              {session.tenant.name} · {session.branch.name}
            </span>
          </div>

          <div className="flex min-h-[48px] items-center justify-between gap-4 px-5 py-2">
            <span className="text-[0.875rem] text-[var(--ink-secondary)]">
              Aktif personel
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[0.9375rem] font-medium text-[var(--ink-primary)]">
                {session.user.fullName}
              </span>
              <StatusBadge
                tone="accent"
                label={ROLE_LABELS_TR[session.user.role]}
                showDot
              />
            </div>
          </div>

          <div className="flex min-h-[48px] items-center justify-between gap-4 px-5 py-2">
            <span className="text-[0.875rem] text-[var(--ink-secondary)]">
              PostgreSQL / Redis sağlığı
            </span>
            <div className="flex items-center gap-2">
              <StatusBadge
                tone={health?.checks.postgres === 'up' ? 'ok' : 'warn'}
                label={
                  health?.checks.postgres === 'up'
                    ? 'PostgreSQL aktif'
                    : 'PostgreSQL bekleniyor'
                }
                showDot
              />
              <StatusBadge
                tone={health?.checks.redis === 'up' ? 'ok' : 'warn'}
                label={
                  health?.checks.redis === 'up' ? 'Redis aktif' : 'Redis bekleniyor'
                }
                showDot
              />
            </div>
          </div>

          <div className="flex min-h-[48px] items-center justify-between gap-4 px-5 py-2">
            <span className="text-[0.875rem] text-[var(--ink-secondary)]">
              Sunucu zaman damgası (epoch ms)
            </span>
            <FigureMono align="right">
              {serverTime ? String(serverTime.server_epoch_ms) : '—'}
            </FigureMono>
          </div>
        </div>
      </section>

      <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>İşletme ve yetki özeti</DrawerTitle>
            <DrawerDescription>
              Aktif oturuma bağlı kiracı kodu, şube zaman dilimi ve yetki anahtarları.
            </DrawerDescription>
          </DrawerHeader>
          <DrawerBody>
            <dl className="flex flex-col gap-4 text-[0.875rem]">
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
                <dt className="text-[var(--ink-secondary)]">Kısa kod</dt>
                <dd>
                  <FigureMono>{session.tenant.shortCode}</FigureMono>
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
                <dt className="text-[var(--ink-secondary)]">İşletme günü başlangıcı</dt>
                <dd>
                  <FigureMono>
                    {String(session.branch.businessDayStartHour).padStart(2, '0')}:00
                  </FigureMono>
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
                <dt className="text-[var(--ink-secondary)]">Kapı çıkış yetkisi</dt>
                <dd>
                  <StatusBadge
                    tone={session.user.permissions.canDoorCheckout ? 'ok' : 'neutral'}
                    label={session.user.permissions.canDoorCheckout ? 'Aktif' : 'Kapalı'}
                    showDot
                  />
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
                <dt className="text-[var(--ink-secondary)]">Kasa tahsilat yetkisi</dt>
                <dd>
                  <StatusBadge
                    tone={session.user.permissions.canCashier ? 'ok' : 'neutral'}
                    label={session.user.permissions.canCashier ? 'Aktif' : 'Kapalı'}
                    showDot
                  />
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--ink-secondary)]">Stok giriş yetkisi</dt>
                <dd>
                  <StatusBadge
                    tone={session.user.permissions.canInventory ? 'ok' : 'neutral'}
                    label={session.user.permissions.canInventory ? 'Aktif' : 'Kapalı'}
                    showDot
                  />
                </dd>
              </div>
            </dl>
          </DrawerBody>
          <DrawerFooter>
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Kapat
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      <PinPadModal
        open={managerPinOpen}
        onOpenChange={setManagerPinOpen}
        title="Yönetici PIN doğrulaması"
        description="Hassas operasyonlar 5 hatalı denemede 5 dakika kilitle korunur ve audit kaydı üretir."
        confirmLabel="Doğrula"
        requireReason
        reasonOptions={['Zorla çıkış onayı', 'Kalem iptali', 'Manuel indirim']}
        loading={managerPinLoading}
        error={managerPinError}
        onSubmit={handleVerifyManagerPin}
      />
    </div>
  );
}
