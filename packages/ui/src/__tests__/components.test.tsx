import * as React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button } from '../components/button';
import { Input } from '../components/input';
import { OfflineBanner } from '../components/offline-banner';
import { OperationsShell } from '../components/app-shell';
import { PinPadModal } from '../components/pin-pad-modal';
import { StatusBadge } from '../components/status-badge';

afterEach(() => {
  cleanup();
});

describe('@cesme/ui foundation components', () => {
  it('renders Button loading and disabled states cleanly', () => {
    render(
      <Button variant="primary" loading>
        Masaya oturt
      </Button>,
    );
    const btn = screen.getByRole('button', { name: 'Masaya oturt' });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-busy', 'true');
  });

  it('renders Input with label and Turkish error alert', () => {
    render(
      <Input
        label="İşletme kodu"
        error="İşletme kodu en az 2 karakter olmalıdır"
      />,
    );
    const input = screen.getByLabelText('İşletme kodu');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'İşletme kodu en az 2 karakter olmalıdır',
    );
  });

  it('renders borderless StatusBadge labels with 14px Lucide icons and no dot pills', () => {
    const { container } = render(
      <div>
        <StatusBadge preset="available" />
        <StatusBadge preset="occupied" />
        <StatusBadge preset="debt_lock" />
        <StatusBadge tone="warn" label="Kritik stok" />
      </div>,
    );

    const available = screen.getByText('Boş').parentElement;
    const occupied = screen.getByText('Dolu').parentElement;
    const debtLock = screen.getByText('Borç kilidi').parentElement;
    const customWarn = screen.getByText('Kritik stok').parentElement;

    for (const badge of [available, occupied, debtLock, customWarn]) {
      expect(badge).toBeInTheDocument();
      expect(badge?.className).toContain('rounded-[4px]');
      expect(badge?.className).not.toMatch(/\bborder\b/);
      expect(badge?.querySelector('svg')).toBeInTheDocument();
    }

    expect(container.querySelector('.rounded-full')).not.toBeInTheDocument();
  });

  it('renders OfflineBanner only when offline with pending queue count', () => {
    const { rerender } = render(<OfflineBanner isOffline={false} pendingCount={2} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    rerender(<OfflineBanner isOffline pendingCount={2} />);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Bağlantı koptu · 2 işlem kuyrukta bekliyor',
    );
  });

  it('captures 4-6 digit PIN input and submits in PinPadModal', () => {
    const onSubmit = vi.fn();
    render(
      <PinPadModal
        open
        onOpenChange={() => undefined}
        title="Hızlı PIN geçişi"
        onSubmit={onSubmit}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '1' }));
    fireEvent.click(screen.getByRole('button', { name: '4' }));
    fireEvent.click(screen.getByRole('button', { name: '5' }));
    fireEvent.click(screen.getByRole('button', { name: '3' }));
    fireEvent.click(screen.getByRole('button', { name: 'Onayla' }));

    expect(onSubmit).toHaveBeenCalledWith({
      pin: '1453',
      userId: undefined,
      reason: undefined,
    });
  });

  it('renders OperationsShell with silent-healthy top bar, unified staff/PIN control, and 256px sidebar', () => {
    const onOpenPinSwitch = vi.fn();
    const { rerender } = render(
      <OperationsShell
        venueName="Çeşme Pilot Beach & Restoran"
        branchName="Ana Şube"
        pageTitle="Masalar"
        activePath="/tables"
        staffName="Deniz Kaya"
        staffRoleLabel="Yönetici"
        onOpenPinSwitch={onOpenPinSwitch}
      >
        <div>İçerik</div>
      </OperationsShell>,
    );

    expect(screen.getByText('Canlı Operasyon')).toBeInTheDocument();
    expect(screen.getByText('Katalog & Stok')).toBeInTheDocument();
    expect(screen.getByText('Yönetim')).toBeInTheDocument();
    expect(screen.getByText('QR Tara')).toBeInTheDocument();

    // Silent-healthy: no online connection indicator in top bar or banner
    expect(screen.queryByText('Bağlantı aktif')).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    // Unified single-line staff/PIN switch button (replaces separate "PIN değiştir")
    expect(screen.queryByRole('button', { name: 'PIN değiştir' })).not.toBeInTheDocument();
    const staffPinButton = screen.getByRole('button', {
      name: 'Deniz Kaya · Yönetici',
    });
    expect(staffPinButton).toBeInTheDocument();
    expect(staffPinButton.className).toContain('h-9');
    fireEvent.click(staffPinButton);
    expect(onOpenPinSwitch).toHaveBeenCalledTimes(1);

    // 256px sidebar and 2-line venue name wrapping
    const sidebar = screen.getByRole('complementary', { name: 'Ana menü' });
    expect(sidebar.className).toContain('lg:w-[256px]');
    const venueTitle = screen.getByText('Çeşme Pilot Beach & Restoran');
    expect(venueTitle.className).toContain('line-clamp-2');
    expect(venueTitle.className).not.toContain('truncate');

    // Offline banner appears only when connectionStatus is offline
    rerender(
      <OperationsShell
        venueName="Çeşme Pilot Beach & Restoran"
        branchName="Ana Şube"
        pageTitle="Masalar"
        activePath="/tables"
        staffName="Deniz Kaya"
        staffRoleLabel="Yönetici"
        connectionStatus="offline"
        pendingOfflineCount={2}
        onOpenPinSwitch={onOpenPinSwitch}
      >
        <div>İçerik</div>
      </OperationsShell>,
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      'Bağlantı koptu · 2 işlem kuyrukta bekliyor',
    );
  });
});
