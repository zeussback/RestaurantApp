import { HttpStatus, type PipeTransform } from '@nestjs/common';
import { ERROR_CODES } from '@cesme/shared';
import type { ZodSchema } from 'zod';
import { ApiException } from '../errors/api-exception';

export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodSchema<T>) {}

  transform(value: unknown): T {
    const parsed = this.schema.safeParse(value);
    if (!parsed.success) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join('.') || '_root';
        const existing = fieldErrors[key] ?? [];
        existing.push(issue.message);
        fieldErrors[key] = existing;
      }
      throw new ApiException(
        ERROR_CODES.VALIDATION_ERROR,
        HttpStatus.BAD_REQUEST,
        undefined,
        { fields: fieldErrors },
      );
    }
    return parsed.data;
  }
}
