import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { CredentialsService } from './credentials.service.js';
import { CustomerCredentialsService } from './customer-credentials.service.js';
import { JwtAuth } from './providers/jwt-auth.provider.js';
import { PrismaRefreshTokenStore } from './prisma-refresh-token-store.js';
import { AuthController } from './auth.controller.js';
import { CustomerAuthController } from './customer-auth.controller.js';

@Module({
  imports: [UsersModule],
  providers: [CredentialsService, CustomerCredentialsService, JwtAuth, PrismaRefreshTokenStore],
  controllers: [AuthController, CustomerAuthController],
})
export class AuthModule {}
