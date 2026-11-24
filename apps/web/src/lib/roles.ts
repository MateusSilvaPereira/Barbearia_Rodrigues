export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrador",
  MANAGER: "Gerente",
  RECEPTIONIST: "Recepcionista",
  BARBER: "Barbeiro",
  FINANCE: "Financeiro",
  STOCKIST: "Estoquista",
  CUSTOMER: "Cliente",
};

/** Classes Tailwind (borda + fundo + texto) para destacar cada papel com uma cor própria. */
export const ROLE_BADGE_CLASSES: Record<string, string> = {
  ADMIN: "border-gold/30 bg-gold/10 text-gold",
  MANAGER: "border-purple/30 bg-purple/10 text-purple",
  RECEPTIONIST: "border-info/30 bg-info/10 text-info",
  BARBER: "border-success/30 bg-success/10 text-success",
  FINANCE: "border-warning/30 bg-warning/10 text-warning",
  STOCKIST: "border-info/30 bg-info/10 text-info",
  CUSTOMER: "border-border bg-muted text-muted-foreground",
};

export const STAFF_ROLE_OPTIONS = [
  { code: "ADMIN", label: "Administrador" },
  { code: "MANAGER", label: "Gerente" },
  { code: "RECEPTIONIST", label: "Recepcionista" },
  { code: "BARBER", label: "Barbeiro" },
  { code: "FINANCE", label: "Financeiro" },
  { code: "STOCKIST", label: "Estoquista" },
] as const;

const STAFF_ROLE_CODES = STAFF_ROLE_OPTIONS.map((r) => r.code) as string[];

export function isStaff(roles: string[] | undefined) {
  return !!roles?.some((r) => STAFF_ROLE_CODES.includes(r));
}
