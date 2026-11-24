import type { RoleCode } from '../common/roles.js';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  active: boolean;
  roles: RoleCode[];
  permissions: string[];
  barberId?: string;
  customerId?: string;
}

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser;
  }
}
