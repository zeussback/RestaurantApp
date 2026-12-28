import type { TenantSummaryDto } from '@cesme/shared';
import { CustomerTenantShell } from '@/components/customer-shell';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') || 'http://localhost:3000';

async function fetchPublicTenant(slug: string): Promise<TenantSummaryDto | null> {
  try {
    const res = await fetch(
      `${API_BASE_URL}/api/v1/public/tenants/${encodeURIComponent(slug)}`,
      { cache: 'no-store' },
    );
    if (!res.ok) {
      return null;
    }
    return (await res.json()) as TenantSummaryDto;
  } catch {
    // Allow graceful rendering of the pilot shell if API is offline during static preview
    if (slug === 'cesme-pilot') {
      return {
        id: '00000000-0000-0000-0000-000000000000',
        slug: 'cesme-pilot',
        shortCode: 'CSME',
        name: 'Çeşme Pilot Beach & Restoran',
        brandAccentHex: '#0F4C81',
        logoUrl: null,
      };
    }
    return null;
  }
}

export default async function TenantMobilePage({
  params,
}: {
  params: Promise<{ tenantSlug: string }>;
}) {
  const { tenantSlug } = await params;
  const tenant = await fetchPublicTenant(tenantSlug);

  return <CustomerTenantShell tenantSlug={tenantSlug} tenant={tenant} />;
}
