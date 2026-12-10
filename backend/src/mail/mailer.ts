/**
 * Sends the emails the API needs. Injected by this abstract class; the
 * implementation is chosen in MailModule (console in development, a real
 * provider in production: plan phase 8).
 */
export abstract class Mailer {
  abstract sendPasswordReset(message: {
    to: string;
    url: string;
    expiresAt: Date;
  }): Promise<void>;
}
