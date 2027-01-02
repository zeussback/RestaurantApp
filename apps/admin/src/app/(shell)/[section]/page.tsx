'use client';

import { useParams } from 'next/navigation';
import { DESKTOP_NAV_GROUPS } from '@cesme/ui';
import { useAuth } from '@/components/auth-provider';

const MODULE_META: Record<string, { label: string }> = Object.fromEntries(
  DESKTOP_NAV_GROUPS.flatMap((group) =>
    group.items.map((item) => [item.id, { label: item.label }]),
  ),
);

export default function FoundationSectionPage() {
  const params = useParams<{ section: string }>();
  const sectionId = params.section ?? 'check-in';
  const meta = MODULE_META[sectionId] ?? { label: 'Operasyon' };
  const { session } = useAuth();

  if (!session) {
    return null;
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-6">
        <div className="flex flex-col gap-2">
          <h2 className="text-[1.125rem] font-semibold leading-[1.3] tracking-[-0.01em] text-[var(--ink-primary)]">
            {meta.label}
          </h2>
          <p className="max-w-[65ch] text-[0.9375rem] leading-[1.5] text-[var(--ink-secondary)]">
            Bu bölüm sıradaki aşamada eklenecek.
          </p>
        </div>
      </section>
    </div>
  );
}
