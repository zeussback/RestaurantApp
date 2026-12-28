'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  DESKTOP_NAV_GROUPS,
  OperationsShell,
  PinPadModal,
  TableSkeletonRows,
} from '@cesme/ui';
import { ROLE_LABELS_TR, useAuth } from '@/components/auth-provider';
import { ApiClientError } from '@/lib/api-client';

const TITLE_BY_PATH: Record<string, string> = Object.fromEntries(
  DESKTOP_NAV_GROUPS.flatMap((g) => g.items.map((item) => [item.href, item.label])),
);

export default function AuthenticatedShellLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { loading, session, isOffline, pinSwitch, logout } = useAuth();

  const [pinModalOpen, setPinModalOpen] = React.useState(false);
  const [selectedStaffId, setSelectedStaffId] = React.useState<string | undefined>(
    undefined,
  );
  const [pinError, setPinError] = React.useState<string | null>(null);
  const [pinSubmitting, setPinSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!loading && !session) {
      router.replace('/login');
    }
  }, [loading, session, router]);

  if (loading || !session) {
    return (
      <div className="min-h-screen bg-[var(--surface-ground)] p-6 lg:p-10">
        <div className="mx-auto max-w-[960px]">
          <TableSkeletonRows rows={6} columns={3} />
        </div>
      </div>
    );
  }

  const pageTitle = TITLE_BY_PATH[pathname] ?? 'Operasyon';

  const handlePinSwitchSubmit = async (payload: {
    pin: string;
    userId?: string;
  }) => {
    setPinError(null);
    setPinSubmitting(true);
    try {
      await pinSwitch({
        pin: payload.pin,
        userId: payload.userId,
      });
      setPinModalOpen(false);
      setSelectedStaffId(undefined);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setPinError(error.message);
      } else {
        setPinError('PIN doğrulaması tamamlanamadı. Tekrar deneyin.');
      }
    } finally {
      setPinSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  return (
    <>
      <OperationsShell
        venueName={session.tenant.name}
        branchName={session.branch.name}
        pageTitle={pageTitle}
        activePath={pathname}
        staffName={session.user.fullName}
        staffRoleLabel={ROLE_LABELS_TR[session.user.role]}
        connectionStatus={isOffline ? 'offline' : 'online'}
        onNavigate={(href) => router.push(href)}
        onOpenPinSwitch={() => {
          setPinError(null);
          setSelectedStaffId(undefined);
          setPinModalOpen(true);
        }}
        onLogout={() => void handleLogout()}
      >
        {children}
      </OperationsShell>

      <PinPadModal
        open={pinModalOpen}
        onOpenChange={setPinModalOpen}
        title="Hızlı personel PIN geçişi"
        description="Ortak cihazda aktif personeli değiştirmek için 4–6 haneli PIN kodunuzu girin."
        confirmLabel="Personeli değiştir"
        staffOptions={session.staffCandidates.map((staff) => ({
          id: staff.id,
          fullName: staff.fullName,
          roleLabel: ROLE_LABELS_TR[staff.role],
        }))}
        selectedStaffId={selectedStaffId}
        onSelectStaff={setSelectedStaffId}
        loading={pinSubmitting}
        error={pinError}
        onSubmit={handlePinSwitchSubmit}
      />
    </>
  );
}
