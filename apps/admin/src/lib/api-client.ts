import type {
  ApiErrorEnvelope,
  AuthMeResponseDto,
  AuthResponseDto,
  HealthCheckResponseDto,
  LoginInput,
  ManagerPinVerificationDto,
  PinSwitchInput,
  SystemTimeResponseDto,
  VerifyManagerPinInput,
} from '@cesme/shared';

const RAW_API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
const API_BASE_URL =
  RAW_API_BASE_URL !== undefined
    ? RAW_API_BASE_URL.replace(/\/+$/, '')
    : 'http://localhost:3000';

const STORAGE_ACCESS_KEY = 'cesme.admin.access_token';
const STORAGE_REFRESH_KEY = 'cesme.admin.refresh_token';

export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export function getStoredTokens(): {
  accessToken: string | null;
  refreshToken: string | null;
} {
  if (typeof window === 'undefined') {
    return { accessToken: null, refreshToken: null };
  }
  return {
    accessToken: window.localStorage.getItem(STORAGE_ACCESS_KEY),
    refreshToken: window.localStorage.getItem(STORAGE_REFRESH_KEY),
  };
}

export function setStoredTokens(accessToken: string, refreshToken: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.setItem(STORAGE_ACCESS_KEY, accessToken);
  window.localStorage.setItem(STORAGE_REFRESH_KEY, refreshToken);
}

export function clearStoredTokens(): void {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.removeItem(STORAGE_ACCESS_KEY);
  window.localStorage.removeItem(STORAGE_REFRESH_KEY);
}

async function requestJson<T>(
  path: string,
  options: RequestInit & { accessToken?: string | null } = {},
): Promise<T> {
  const { accessToken, headers, ...rest } = options;
  const res = await fetch(`${API_BASE_URL}/api/v1${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...(headers ?? {}),
    },
  });

  const data = (await res.json().catch(() => null)) as T | ApiErrorEnvelope | null;

  if (!res.ok) {
    const errBody = data as ApiErrorEnvelope | null;
    throw new ApiClientError(
      res.status,
      errBody?.error?.code ?? 'INTERNAL_ERROR',
      errBody?.error?.message ?? 'İşlem tamamlanamadı. Lütfen tekrar deneyin.',
      errBody?.error?.details,
    );
  }

  return data as T;
}

export const adminApi = {
  login(input: LoginInput): Promise<AuthResponseDto> {
    return requestJson<AuthResponseDto>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  refresh(refreshToken: string): Promise<AuthResponseDto> {
    return requestJson<AuthResponseDto>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
  },

  logout(accessToken: string): Promise<{ loggedOut: true }> {
    return requestJson<{ loggedOut: true }>('/auth/logout', {
      method: 'POST',
      accessToken,
    });
  },

  me(accessToken: string): Promise<AuthMeResponseDto> {
    return requestJson<AuthMeResponseDto>('/auth/me', {
      method: 'GET',
      accessToken,
    });
  },

  pinSwitch(accessToken: string, input: PinSwitchInput): Promise<AuthResponseDto> {
    return requestJson<AuthResponseDto>('/auth/pin-switch', {
      method: 'POST',
      accessToken,
      body: JSON.stringify(input),
    });
  },

  verifyManagerPin(
    accessToken: string,
    input: VerifyManagerPinInput,
  ): Promise<ManagerPinVerificationDto> {
    return requestJson<ManagerPinVerificationDto>('/auth/verify-manager-pin', {
      method: 'POST',
      accessToken,
      body: JSON.stringify(input),
    });
  },

  health(): Promise<HealthCheckResponseDto> {
    return requestJson<HealthCheckResponseDto>('/health', { method: 'GET' });
  },

  systemTime(): Promise<SystemTimeResponseDto> {
    return requestJson<SystemTimeResponseDto>('/system/time', { method: 'GET' });
  },
};
