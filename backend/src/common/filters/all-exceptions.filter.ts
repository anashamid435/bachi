import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

export const SERVER_ERROR_MESSAGE =
  'Something went wrong on our side. Please try again.';

/**
 * Plain sentences for requests Express could not read (body parser, URL
 * decoding), in place of the parser's own wording.
 */
const UNREADABLE_MESSAGES: Record<number, string> = {
  413: 'The request is too large.',
  415: 'The request is in a format this route does not take.',
};
const UNREADABLE_JSON_MESSAGE =
  'The request could not be read. Check that it is valid JSON.';
const UNREADABLE_ADDRESS_MESSAGE = 'The web address could not be read.';
const UNREADABLE_MESSAGE = 'The request could not be read.';

/**
 * Every error leaves the API in one shape: `{ statusCode, message, ... }`.
 * Nest's own exceptions keep their body (so `code`, `retryAfterSeconds` and
 * the like reach the apps). Anything else is logged with its stack and
 * answered 500 with a plain sentence, never internal details.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost): void {
    if (host.getType() !== 'http') {
      throw exception;
    }
    const http = host.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();

    // Nest wraps parser errors in an HttpException; the original is its cause.
    const raw =
      exception instanceof HttpException ? exception.cause : exception;
    const unreadableStatus = clientErrorStatus(raw);
    if (unreadableStatus) {
      res.status(unreadableStatus).json({
        statusCode: unreadableStatus,
        message: unreadableMessage(raw, unreadableStatus),
      });
      return;
    }

    if (exception instanceof HttpException) {
      this.answerHttpException(exception, req, res);
      return;
    }

    this.logger.error(
      `${req.method} ${req.originalUrl} failed`,
      exception instanceof Error ? exception.stack : String(exception),
    );
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: SERVER_ERROR_MESSAGE,
      error: 'Internal Server Error',
    });
  }

  private answerHttpException(
    exception: HttpException,
    req: Request,
    res: Response,
  ): void {
    const status = exception.getStatus();
    const body = exception.getResponse();
    if (status >= 500) {
      this.logger.error(
        `${req.method} ${req.originalUrl} failed`,
        exception.stack,
      );
    }
    res
      .status(status)
      .json(
        typeof body === 'string'
          ? { statusCode: status, message: body }
          : { statusCode: status, ...body },
      );
  }
}

function unreadableMessage(error: unknown, status: number): string {
  if (error instanceof SyntaxError) return UNREADABLE_JSON_MESSAGE;
  if (error instanceof URIError) return UNREADABLE_ADDRESS_MESSAGE;
  return UNREADABLE_MESSAGES[status] ?? UNREADABLE_MESSAGE;
}

/** The 4xx status of an error raised by Express middleware (e.g. body-parser). */
function clientErrorStatus(exception: unknown): number | null {
  if (typeof exception !== 'object' || exception === null) return null;
  const { status, statusCode } = exception as {
    status?: unknown;
    statusCode?: unknown;
  };
  const value = typeof status === 'number' ? status : statusCode;
  return typeof value === 'number' && value >= 400 && value < 500
    ? value
    : null;
}
