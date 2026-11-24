export const ROLE_CODES = [
  'ADMIN',
  'MANAGER',
  'RECEPTIONIST',
  'BARBER',
  'FINANCE',
  'STOCKIST',
  'CUSTOMER',
] as const;

export type RoleCode = (typeof ROLE_CODES)[number];

/** Papéis atribuíveis a usuários internos (a conta de CUSTOMER nasce pelo fluxo público). */
export const STAFF_ROLE_CODES = [
  'ADMIN',
  'MANAGER',
  'RECEPTIONIST',
  'BARBER',
  'FINANCE',
  'STOCKIST',
] as const;

export type StaffRoleCode = (typeof STAFF_ROLE_CODES)[number];

export const ROLE_LABELS: Record<RoleCode, string> = {
  ADMIN: 'Administrador',
  MANAGER: 'Gerente',
  RECEPTIONIST: 'Recepcionista',
  BARBER: 'Barbeiro',
  FINANCE: 'Financeiro',
  STOCKIST: 'Estoquista',
  CUSTOMER: 'Cliente',
};
