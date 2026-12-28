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

  it('renders StatusBadge presets with explicit Turkish text labels', () => {
    render(
      <div>
        <StatusBadge preset="available" />
        <StatusBadge preset="occupied" />
        <StatusBadge preset="debt_lock" />
      </div>,
    );
    expect(screen.getByText('Boş')).toBeInTheDocument();
    expect(screen.getByText('Dolu')).toBeInTheDocument();
    expect(screen.getByText('Borç kilidi')).toBeInTheDocument();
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

  it('renders OperationsShell with 3 desktop groups and 4 mobile waiter tabs', () => {
    render(
      <OperationsShell
        venueName="Çeşme Pilot Beach & Restoran"
        branchName="Ana Şube"
        pageTitle="Masalar"
        activePath="/tables"
        staffName="Deniz Kaya"
        staffRoleLabel="Yönetici"
        onOpenPinSwitch={() => undefined}
      >
        <div>İçerik</div>
      </OperationsShell>,
    );

    expect(screen.getByText('Canlı Operasyon')).toBeInTheDocument();
    expect(screen.getByText('Katalog & Stok')).toBeInTheDocument();
    expect(screen.getByText('Yönetim')).toBeInTheDocument();
    expect(screen.getByText('QR Tara')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'PIN değiştir' })).toBeInTheDocument();
  });
});
