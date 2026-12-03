import { Policy, type PolicyBefore } from '@nestjs/authorization';
import type { AuthUser } from '../users/user.types.js';

@Policy()
export class CouponsPolicy implements PolicyBefore<AuthUser> {
  before(user: AuthUser | null) {
    if (user?.roles.includes('ADMIN')) return true;
  }

  manage(user: AuthUser | null) {
    return !!user?.roles.includes('MANAGER');
  }

  /** Qualquer pessoa da equipe que vende pode consultar/pré-visualizar um cupom no PDV. */
  use(user: AuthUser | null) {
    return !!user?.roles.some((r) => ['MANAGER', 'RECEPTIONIST'].includes(r));
  }
}
