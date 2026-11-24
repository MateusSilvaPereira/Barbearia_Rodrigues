import { Policy, type PolicyBefore } from '@nestjs/authorization';
import type { AuthUser } from './user.types.js';

@Policy()
export class UsersPolicy implements PolicyBefore<AuthUser> {
  before(user: AuthUser | null) {
    if (user?.roles.includes('ADMIN')) return true;
  }

  manage(user: AuthUser | null) {
    return !!user?.roles.includes('MANAGER');
  }

  viewSelf(user: AuthUser | null, userId: string) {
    return !!user && user.id === userId;
  }
}
