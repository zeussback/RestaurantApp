'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import { loginSchema } from '@cesme/shared';
import { Button, Input } from '@cesme/ui';
import { useAuth } from '@/components/auth-provider';
import { ApiClientError } from '@/lib/api-client';

export default function LoginPage() {
  const router = useRouter();
  const { session, loading: authLoading, login } = useAuth();

  const [tenantSlug, setTenantSlug] = React.useState('cesme-pilot');
  const [identifier, setIdentifier] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!authLoading && session) {
      router.replace('/check-in');
    }
  }, [authLoading, session, router]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const parsed = loginSchema.safeParse({
      tenantSlug,
      identifier,
      password,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? '_root');
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await login(parsed.data);
      router.replace('/check-in');
    } catch (error) {
      if (error instanceof ApiClientError) {
        setFormError(error.message);
      } else {
        setFormError('Sunucuya bağlanılamadı. Ağ bağlantısını kontrol edin.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--surface-ground)] px-4 py-8">
      <div className="w-full max-w-[420px] rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-6 sm:p-8">
        <div className="mb-6 flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-[var(--ink-primary)]">
            <ShieldCheck className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            <h1 className="text-[1.5rem] font-semibold leading-[1.25] tracking-[-0.02em]">
              Personel girişi
            </h1>
          </div>
          <p className="text-[0.875rem] leading-[1.45] text-[var(--ink-secondary)]">
            İşletme paneline ve saha ekranlarına erişmek için bilgilerinizi girin.
          </p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4" noValidate>
          <Input
            label="İşletme kodu"
            name="tenantSlug"
            autoComplete="organization"
            value={tenantSlug}
            onChange={(e) => setTenantSlug(e.target.value)}
            placeholder="cesme-pilot"
            error={fieldErrors.tenantSlug}
          />

          <Input
            label="E-posta veya telefon"
            name="identifier"
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="admin@cesme-pilot.local"
            error={fieldErrors.identifier}
          />

          <Input
            label="Şifre"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Şifrenizi girin"
            error={fieldErrors.password}
          />

          {formError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[6px] border border-[#FECACA] bg-[var(--signal-block-tint)] px-3 py-2.5 text-[0.8125rem] leading-[1.4] text-[var(--signal-block)]"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>{formError}</span>
            </div>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            size="touch"
            loading={submitting}
            className="mt-2 w-full"
          >
            Giriş yap
          </Button>
        </form>
      </div>
    </div>
  );
}
