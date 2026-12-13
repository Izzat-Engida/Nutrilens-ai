import { Body, Controller, Delete, Get, HttpCode, Put } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UpdateAccountDto } from './dto/update-account.dto.js';
import type { User } from './user.entity.js';
import { toAccountUser, toPublicUser } from './user.mapper.js';
import { UsersService } from './users.service.js';

/** The signed-in user's own account: `/api/accounts/account/`. */
@ApiTags('accounts')
@ApiBearerAuth()
@Controller('accounts/account')
export class AccountController {
  constructor(private readonly users: UsersService) {}

  /** The signed-in user (after Clerk sign-in; links or creates the account on the first call). */
  @Get()
  me(@CurrentUser() user: User) {
    return { user: toPublicUser(user) };
  }

  @Put()
  async update(@CurrentUser() user: User, @Body() body: UpdateAccountDto) {
    const updated = await this.users.updateAccount(user.id, {
      fullName: body.full_name,
    });
    return { message: 'Account updated', user: toAccountUser(updated) };
  }

  @Delete()
  @HttpCode(204)
  async remove(@CurrentUser() user: User) {
    await this.users.remove(user.id);
  }
}
