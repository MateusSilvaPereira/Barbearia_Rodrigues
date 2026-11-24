import { Injectable } from '@nestjs/common';
import { AuthenticationRegistry, JwtBearerProvider } from '@nestjs/authentication';
import { UsersService } from '../../users/users.service.js';
import type { AuthUser } from '../../users/user.types.js';

@Injectable()
export class JwtAuth extends JwtBearerProvider<AuthUser> {
  constructor(
    private readonly users: UsersService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this, { order: 1 });
  }

  validate({ sub }: { sub: string }) {
    return sub ? this.users.findById(sub) : null;
  }
}
