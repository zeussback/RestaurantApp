import { HttpException, HttpStatus } from '@nestjs/common';
import { ERROR_MESSAGES_TR, type ErrorCode } from '@cesme/shared';

export class ApiException extends HttpException {
  public readonly code: ErrorCode;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: ErrorCode,
    status: HttpStatus,
    message?: string,
    details?: Record<string, unknown>,
  ) {
    const resolvedMessage = message ?? ERROR_MESSAGES_TR[code];
    super(
      {
        error: {
          code,
          message: resolvedMessage,
          ...(details ? { details } : {}),
        },
      },
      status,
    );
    this.code = code;
    this.details = details;
  }
}
