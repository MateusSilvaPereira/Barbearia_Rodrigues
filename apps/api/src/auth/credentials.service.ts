import { Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { UsersService } from '../users/users.service.js';

@Injectable()
export class CredentialsService {
  constructor(
    private readonly users: UsersService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  /** Retorna o usuário autenticado, ou `null` se o e-mail ou a senha estiverem incorretos. */
  async verify(email: string, password: string) {
    const found = await this.users.findCredentialsByEmail(email);
    const valid = await this.passwordHasher.verify(password, found?.passwordHash);
    if (!valid || !found) return null;

    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      await this.users.updatePasswordHash(found.authUser.id, await this.passwordHasher.hash(password));
    }
    return found.authUser;
  }
}
