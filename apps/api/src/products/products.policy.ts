import { Policy, type PolicyBefore } from '@nestjs/authorization';
import type { AuthUser } from '../users/user.types.js';

@Policy()
export class ProductsPolicy implements PolicyBefore<AuthUser> {
  before(user: AuthUser | null) {
    if (user?.roles.includes('ADMIN')) return true;
  }

  view(user: AuthUser | null) {
    return !!user?.roles.some((r) => ['MANAGER', 'STOCKIST', 'RECEPTIONIST'].includes(r));
  }

  manage(user: AuthUser | null) {
    return !!user?.roles.some((r) => ['MANAGER', 'STOCKIST'].includes(r));
  }
}
