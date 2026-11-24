import { Module } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { UsersController } from './users.controller.js';
import { UsersPolicy } from './users.policy.js';

@Module({
  providers: [UsersService, UsersPolicy],
  controllers: [UsersController],
  exports: [UsersService],
})
export class UsersModule {}
