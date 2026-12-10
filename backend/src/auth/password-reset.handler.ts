import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  PasswordResetHandler,
  type PasswordResetAccount,
  type PasswordResetLink,
} from '@nestjs/authentication';
import { Mailer } from '../mail/mailer.js';
import { UsersService } from '../users/users.service.js';

@Injectable()
export class AppPasswordResetHandler extends PasswordResetHandler {
  constructor(
    private readonly users: UsersService,
    private readonly mailer: Mailer,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler('passwordReset', this);
  }

  async findUser(email: string): Promise<PasswordResetAccount | null> {
    const found = await this.users.findCredentials(email);
    if (!found) return null;
    return {
      id: String(found.user.id),
      email: found.user.email,
      passwordHash: found.passwordHash,
    };
  }

  send({ email, url, expiresAt }: PasswordResetLink) {
    return this.mailer.sendPasswordReset({ to: email, url, expiresAt });
  }

  updatePassword(userId: string, passwordHash: string) {
    return this.users.updatePasswordHash(Number(userId), passwordHash);
  }
}
