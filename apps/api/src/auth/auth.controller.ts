import { Body, Controller, HttpCode, Post, UnauthorizedException } from '@nestjs/common';
import { Public, TokenService } from '@nestjs/authentication';
import { CredentialsService } from './credentials.service.js';
import { UsersService } from '../users/users.service.js';
import { loginSchema, type LoginInput } from './dto/login.schema.js';

@Public()
@Controller('auth')
export class AuthController {
  constructor(
    private readonly credentials: CredentialsService,
    private readonly tokens: TokenService,
    private readonly users: UsersService,
  ) {}

  @Post('login')
  @HttpCode(200)
  async login(@Body({ schema: loginSchema }) body: LoginInput) {
    const user = await this.credentials.verify(body.email, body.password);
    if (!user) throw new UnauthorizedException('E-mail ou senha inválidos');

    await this.users.touchLastLogin(user.id);
    const issued = await this.tokens.issue(user.id, { method: 'password' });
    return { ...issued, user };
  }

  @Post('refresh')
  @HttpCode(200)
  refresh(@Body('refreshToken') refreshToken: string) {
    return this.tokens.refresh(refreshToken);
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@Body('refreshToken') refreshToken: string) {
    await this.tokens.revoke(refreshToken);
  }
}
