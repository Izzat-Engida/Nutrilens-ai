import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { ValidationFailedException } from '../pipes/validation.pipe.js';

/** Message from an HttpException body: `{ message }`, a plain string, or an array of messages. */
const messageOf = (exception: HttpException) => {
  const body = exception.getResponse();
  if (typeof body === 'string') return body;
  const message = (body as { message?: unknown }).message;
  if (Array.isArray(message)) return message.join(' ');
  if (typeof message === 'string') return message;
  return exception.message;
};

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();

    if (exception instanceof ValidationFailedException) {
      res.status(HttpStatus.BAD_REQUEST).json(exception.fields);
      return;
    }

    if (exception instanceof HttpException) {
      res.status(exception.getStatus()).json({ detail: messageOf(exception) });
      return;
    }

    this.logger.error(
      exception instanceof Error
        ? (exception.stack ?? exception.message)
        : String(exception),
    );
    res
      .status(HttpStatus.INTERNAL_SERVER_ERROR)
      .json({ detail: 'Something went wrong on our side.' });
  }
}
