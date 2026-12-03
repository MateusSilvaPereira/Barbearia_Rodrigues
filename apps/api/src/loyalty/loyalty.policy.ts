import { Policy, type PolicyBefore } from '@nestjs/authorization';
import type { AuthUser } from '../users/user.types.js';

const STAFF_ROLES = ['MANAGER', 'RECEPTIONIST', 'FINANCE'];

@Policy()
export class LoyaltyPolicy implements PolicyBefore<AuthUser> {
  before(user: AuthUser | null) {
    if (user?.roles.includes('ADMIN')) return true;
  }

  view(user: AuthUser | null) {
    return !!user?.roles.some((r) => STAFF_ROLES.includes(r));
  }

  manage(user: AuthUser | null) {
    return !!user?.roles.some((r) => ['MANAGER', 'FINANCE'].includes(r));
  }

  /** O próprio cliente pode consultar seu saldo e extrato. */
  viewSelf(user: AuthUser | null) {
    return !!user?.customerId;
  }
}
