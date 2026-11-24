import { Body, Controller, HttpCode, Post, UnauthorizedException } from '@nestjs/common';
import { Public, TokenService } from '@nestjs/authentication';
import { CustomerCredentialsService } from './customer-credentials.service.js';
import { UsersService } from '../users/users.service.js';
import {
  customerLoginSchema,
  customerRegisterSchema,
  type CustomerLoginInput,
  type CustomerRegisterInput,
} from './dto/customer-auth.schema.js';

@Public()
@Controller('auth/customer')
export class CustomerAuthController {
  constructor(
    private readonly credentials: CustomerCredentialsService,
    private readonly tokens: TokenService,
    private readonly users: UsersService,
  ) {}

  @Post('register')
  @HttpCode(200)
  async register(@Body({ schema: customerRegisterSchema }) body: CustomerRegisterInput) {
    const { userId } = await this.credentials.register(body);
    const issued = await this.tokens.issue(userId, { method: 'password' });
    const user = await this.users.findById(userId);
    return { ...issued, user };
  }

  @Post('login')
  @HttpCode(200)
  async login(@Body({ schema: customerLoginSchema }) body: CustomerLoginInput) {
    const user = await this.credentials.verify(body.phone, body.password);
    if (!user) throw new UnauthorizedException('Telefone ou senha inválidos');

    await this.users.touchLastLogin(user.id);
    const issued = await this.tokens.issue(user.id, { method: 'password' });
    return { ...issued, user };
  }
}
