import { Policy, type PolicyBefore } from '@nestjs/authorization';
import type { AuthUser } from '../users/user.types.js';

@Policy()
export class PaymentMethodsPolicy implements PolicyBefore<AuthUser> {
  before(user: AuthUser | null) {
    if (user?.roles.includes('ADMIN')) return true;
  }

  /** Qualquer funcionário pode ver/usar no PDV; só gestão cria/edita. */
  view(user: AuthUser | null) {
    return !!user && user.roles.length > 0 && !user.roles.includes('CUSTOMER');
  }

  manage(user: AuthUser | null) {
    return !!user?.roles.some((r) => ['MANAGER', 'FINANCE'].includes(r));
  }
}
