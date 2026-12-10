import { Module } from '@nestjs/common';
import { ConsoleMailer } from './console-mailer.js';
import { Mailer } from './mailer.js';

@Module({
  providers: [{ provide: Mailer, useClass: ConsoleMailer }],
  exports: [Mailer],
})
export class MailModule {}
