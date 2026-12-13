import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StorageModule } from '../storage/storage.module.js';
import { AccountController } from './account.controller.js';
import { User } from './user.entity.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([User]), StorageModule],
  controllers: [AccountController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
