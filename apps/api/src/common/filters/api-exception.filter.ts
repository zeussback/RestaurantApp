import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ERROR_CODES, ERROR_MESSAGES_TR } from '@cesme/shared';
import type { Response } from 'express';
import { ApiException } from '../errors/api-exception';

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    if (exception instanceof ApiException) {
      response.status(exception.getStatus()).json(exception.getResponse());
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const raw = exception.getResponse();
      const message =
        typeof raw === 'string'
          ? raw
          : typeof raw === 'object' && raw !== null && 'message' in raw
            ? Array.isArray((raw as { message: unknown }).message)
              ? ((raw as { message: string[] }).message).join(', ')
              : String((raw as { message: unknown }).message)
            : ERROR_MESSAGES_TR.INTERNAL_ERROR;

      const code =
        status === HttpStatus.UNAUTHORIZED
          ? ERROR_CODES.UNAUTHORIZED
          : status === HttpStatus.FORBIDDEN
            ? ERROR_CODES.FORBIDDEN
            : status === HttpStatus.NOT_FOUND
              ? ERROR_CODES.NOT_FOUND
              : status === HttpStatus.CONFLICT
                ? ERROR_CODES.CONFLICT
                : status === HttpStatus.BAD_REQUEST
                  ? ERROR_CODES.VALIDATION_ERROR
                  : ERROR_CODES.INTERNAL_ERROR;

      response.status(status).json({
        error: {
          code,
          message,
        },
      });
      return;
    }

    this.logger.error(
      JSON.stringify({
        event: 'unhandled_exception',
        error: exception instanceof Error ? exception.message : String(exception),
        stack: exception instanceof Error ? exception.stack : undefined,
      }),
    );

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      error: {
        code: ERROR_CODES.INTERNAL_ERROR,
        message: ERROR_MESSAGES_TR.INTERNAL_ERROR,
      },
    });
  }
}
