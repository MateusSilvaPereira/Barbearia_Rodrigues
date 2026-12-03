import { Policy, type PolicyBefore } from '@nestjs/authorization';
import type { AuthUser } from '../users/user.types.js';

const STAFF_ROLES = ['MANAGER', 'FINANCE'];

@Policy()
export class CommissionsPolicy implements PolicyBefore<AuthUser> {
  before(user: AuthUser | null) {
    if (user?.roles.includes('ADMIN')) return true;
  }

  manage(user: AuthUser | null) {
    return !!user?.roles.some((r) => STAFF_ROLES.includes(r));
  }

  /** Equipe financeira vê tudo; um barbeiro só a própria comissão (escopo aplicado no controller). */
  view(user: AuthUser | null) {
    return !!user && (user.roles.some((r) => STAFF_ROLES.includes(r)) || user.roles.includes('BARBER'));
  }
}
