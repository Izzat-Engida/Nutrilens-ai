import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { Mailer } from './mailer.js';

/**
 * Development mailer: writes the email to the log instead of sending it, so
 * a reset link can be copied from the terminal. In production it logs only
 * that a mail was due (a reset link is a password, it must not reach logs).
 */
@Injectable()
export class ConsoleMailer extends Mailer {
  private readonly logger = new Logger('Mail');
  private readonly production: boolean;

  constructor(config: ConfigService<Env, true>) {
    super();
    this.production = config.get('NODE_ENV', { infer: true }) === 'production';
  }

  sendPasswordReset({
    to,
    url,
    expiresAt,
  }: {
    to: string;
    url: string;
    expiresAt: Date;
  }) {
    if (this.production) {
      this.logger.warn(
        'Password reset requested but no mail provider is configured; nothing was sent.',
      );
    } else {
      this.logger.log(
        `Password reset for ${to} (valid until ${expiresAt.toISOString()}): ${url}`,
      );
    }
    return Promise.resolve();
  }
}
