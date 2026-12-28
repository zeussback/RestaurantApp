'use client';

import * as React from 'react';
import {
  Activity,
  Bell,
  Building2,
  ClipboardList,
  KeyRound,
  LayoutGrid,
  LogOut,
  Package,
  Percent,
  QrCode,
  SlidersHorizontal,
  UserCog,
  Users,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '../lib/cn';
import { Button } from './button';
import { OfflineBanner } from './offline-banner';

export interface NavItemConfig {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
  count?: number;
  disabled?: boolean;
}

export interface NavGroupConfig {
  label: string;
  items: NavItemConfig[];
}

export const DESKTOP_NAV_GROUPS: NavGroupConfig[] = [
  {
    label: 'Canlı Operasyon',
    items: [
      { id: 'feed', label: 'Akış', href: '/feed', icon: Activity },
      { id: 'check-in', label: 'Giriş / Çıkış', href: '/check-in', icon: QrCode },
      { id: 'tables', label: 'Masalar', href: '/tables', icon: LayoutGrid },
      { id: 'orders', label: 'Siparişler', href: '/orders', icon: ClipboardList },
      { id: 'calls', label: 'Çağrılar', href: '/calls', icon: Bell },
    ],
  },
  {
    label: 'Katalog & Stok',
    items: [
      { id: 'menu', label: 'Menü', href: '/menu', icon: UtensilsCrossed },
      { id: 'inventory', label: 'Envanter', href: '/inventory', icon: Package },
      { id: 'campaigns', label: 'Kampanyalar', href: '/campaigns', icon: Percent },
    ],
  },
  {
    label: 'Yönetim',
    items: [
      { id: 'customers', label: 'Müşteriler', href: '/customers', icon: Users },
      { id: 'staff', label: 'Personeller', href: '/staff', icon: UserCog },
      {
        id: 'branches',
        label: 'Şubeler',
        href: '/branches',
        icon: Building2,
        badge: 'Faz 2',
      },
      { id: 'setup', label: 'Kurulum', href: '/setup', icon: SlidersHorizontal },
    ],
  },
];

export const WAITER_MOBILE_TABS: NavItemConfig[] = [
  { id: 'check-in', label: 'QR Tara', href: '/check-in', icon: QrCode },
  { id: 'tables', label: 'Masalar', href: '/tables', icon: LayoutGrid },
  { id: 'orders', label: 'Siparişler', href: '/orders', icon: ClipboardList },
  { id: 'calls', label: 'Çağrılar', href: '/calls', icon: Bell },
];

export interface OperationsShellProps {
  venueName: string;
  branchName: string;
  pageTitle: string;
  activePath: string;
  staffName: string;
  staffRoleLabel: string;
  connectionStatus?: 'online' | 'offline';
  pendingOfflineCount?: number;
  pendingOrdersCount?: number;
  activeCallsCount?: number;
  primaryAction?: React.ReactNode;
  onNavigate?: (href: string) => void;
  onOpenPinSwitch?: () => void;
  onLogout?: () => void;
  children: React.ReactNode;
}

export function OperationsShell({
  venueName,
  branchName,
  pageTitle,
  activePath,
  staffName,
  staffRoleLabel,
  connectionStatus = 'online',
  pendingOfflineCount = 0,
  pendingOrdersCount = 0,
  activeCallsCount = 0,
  primaryAction,
  onNavigate,
  onOpenPinSwitch,
  onLogout,
  children,
}: OperationsShellProps) {
  const isOffline = connectionStatus === 'offline';

  const handleLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    href: string,
  ) => {
    if (onNavigate) {
      event.preventDefault();
      onNavigate(href);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--surface-ground)] text-[var(--ink-primary)]">
      <OfflineBanner isOffline={isOffline} pendingCount={pendingOfflineCount} />

      <div className="flex min-h-screen">
        {/* Desktop 3-Group Sidebar (>= 1024px) */}
        <aside
          aria-label="Ana menü"
          className="hidden lg:flex lg:w-[240px] lg:shrink-0 lg:flex-col lg:border-r lg:border-[var(--border-hairline)] lg:bg-[var(--surface-subtle)]"
        >
          <div className="flex h-14 flex-col justify-center border-b border-[var(--border-hairline)] px-4">
            <span className="truncate text-[0.9375rem] font-semibold leading-[1.25] text-[var(--ink-primary)]">
              {venueName}
            </span>
            <span className="truncate text-[0.8125rem] text-[var(--ink-secondary)]">
              {branchName}
            </span>
          </div>

          <nav className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
            {DESKTOP_NAV_GROUPS.map((group) => (
              <div key={group.label} className="flex flex-col gap-1">
                <div className="px-2 pb-1 text-[0.8125rem] font-medium text-[var(--ink-muted)]">
                  {group.label}
                </div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    activePath === item.href ||
                    (item.href !== '/' && activePath.startsWith(`${item.href}/`));

                  return (
                    <a
                      key={item.id}
                      href={item.href}
                      onClick={(e) => handleLinkClick(e, item.href)}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'flex h-9 items-center gap-2.5 rounded-[6px] px-2.5 text-[0.875rem] font-medium leading-[1.35]',
                        'transition-[color,background-color] duration-150 ease-[cubic-bezier(0.2,0,0,1)]',
                        isActive
                          ? 'bg-[var(--accent-aegean-tint)] text-[var(--accent-aegean)]'
                          : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-card)] hover:text-[var(--ink-primary)]',
                      )}
                    >
                      <Icon
                        className="h-[18px] w-[18px] shrink-0"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.badge ? (
                        <span className="rounded-[4px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-1.5 py-0.5 text-[0.75rem] font-normal text-[var(--ink-muted)]">
                          {item.badge}
                        </span>
                      ) : null}
                    </a>
                  );
                })}
              </div>
            ))}
          </nav>

          {onLogout ? (
            <div className="border-t border-[var(--border-hairline)] p-3">
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start"
                onClick={onLogout}
              >
                <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Oturumu kapat</span>
              </Button>
            </div>
          ) : null}
        </aside>

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar (56px, calm 3-item right group) */}
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 lg:px-8">
            <div className="min-w-0">
              <h1 className="truncate text-[1.25rem] font-semibold leading-[1.25] tracking-[-0.02em] text-[var(--ink-primary)] lg:text-[1.5rem]">
                {pageTitle}
              </h1>
            </div>

            <div className="flex items-center gap-3">
              {/* Item 1: Connection / Print Bridge Status */}
              <div
                className="hidden items-center gap-2 text-[0.8125rem] font-medium text-[var(--ink-secondary)] sm:flex"
                aria-label="Bağlantı durumu"
              >
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    isOffline
                      ? 'bg-[var(--signal-warn)]'
                      : 'bg-[var(--signal-ok)]',
                  )}
                  aria-hidden="true"
                />
                <span>{isOffline ? 'Çevrimdışı' : 'Bağlantı aktif'}</span>
              </div>

              {/* Item 2: Active Staff + Fast PIN Switch */}
              <div className="flex items-center gap-2">
                <div className="hidden flex-col items-end md:flex">
                  <span className="text-[0.875rem] font-medium leading-[1.2] text-[var(--ink-primary)]">
                    {staffName}
                  </span>
                  <span className="text-[0.8125rem] leading-[1.2] text-[var(--ink-muted)]">
                    {staffRoleLabel}
                  </span>
                </div>
                {onOpenPinSwitch ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={onOpenPinSwitch}
                    className="min-h-[40px]"
                  >
                    <KeyRound
                      className="h-4 w-4 shrink-0"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>PIN değiştir</span>
                  </Button>
                ) : null}
              </div>

              {/* Item 3: Optional Single Primary Action */}
              {primaryAction ? <div className="hidden sm:block">{primaryAction}</div> : null}
            </div>
          </header>

          {/* Fluid Content Area (max 1440px, bottom padding for mobile 64px tab bar) */}
          <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 pb-24 lg:px-8 lg:py-8 lg:pb-8">
            {children}
          </main>
        </div>
      </div>

      {/* Waiter / Door Staff Mobile 4-Tab Bottom Bar (< 1024px) */}
      <nav
        aria-label="Mobil saha menüsü"
        className="fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-4 border-t border-[var(--border-hairline)] bg-[var(--surface-card)] lg:hidden"
      >
        {WAITER_MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            activePath === tab.href ||
            (tab.href !== '/' && activePath.startsWith(`${tab.href}/`));
          const count =
            tab.id === 'orders'
              ? pendingOrdersCount
              : tab.id === 'calls'
                ? activeCallsCount
                : 0;

          return (
            <a
              key={tab.id}
              href={tab.href}
              onClick={(e) => handleLinkClick(e, tab.href)}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'relative flex min-h-[48px] flex-col items-center justify-center gap-1 px-1 text-[0.8125rem] font-medium',
                'transition-colors duration-150 ease-[cubic-bezier(0.2,0,0,1)]',
                isActive
                  ? 'text-[var(--accent-aegean)]'
                  : 'text-[var(--ink-secondary)]',
              )}
            >
              <span className="relative inline-flex">
                <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                {count > 0 ? (
                  <span className="figure-mono absolute -right-3 -top-1.5 inline-flex min-w-[18px] items-center justify-center rounded-[4px] bg-[var(--signal-warn)] px-1 text-[0.75rem] font-medium leading-[1.2] text-[var(--surface-card)]">
                    {count}
                  </span>
                ) : null}
              </span>
              <span className="truncate">{tab.label}</span>
            </a>
          );
        })}
      </nav>
    </div>
  );
}
