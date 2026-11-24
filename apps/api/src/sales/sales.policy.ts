import { Policy, type PolicyBefore } from '@nestjs/authorization';
import type { AuthUser } from '../users/user.types.js';

@Policy()
export class SalesPolicy implements PolicyBefore<AuthUser> {
  before(user: AuthUser | null) {
    if (user?.roles.includes('ADMIN')) return true;
  }

  manage(user: AuthUser | null) {
    return !!user?.roles.some((r) => ['MANAGER', 'RECEPTIONIST'].includes(r));
  }

  view(user: AuthUser | null) {
    return !!user?.roles.some((r) => ['MANAGER', 'RECEPTIONIST', 'FINANCE'].includes(r));
  }
}
