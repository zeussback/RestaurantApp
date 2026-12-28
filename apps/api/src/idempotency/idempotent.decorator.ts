import { SetMetadata } from '@nestjs/common';

export const IDEMPOTENCY_METADATA_KEY = 'cesme:idempotency';

export interface IdempotentOptions {
  required?: boolean;
  ttlSeconds?: number;
}

export const Idempotent = (options: IdempotentOptions = {}) =>
  SetMetadata(IDEMPOTENCY_METADATA_KEY, {
    required: options.required ?? true,
    ttlSeconds: options.ttlSeconds ?? 86_400,
  });
