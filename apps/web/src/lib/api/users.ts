import { apiFetch } from "@/lib/api-client";
import type { AuthUser } from "@/stores/auth-store";

export type StaffRoleCode =
  | "ADMIN"
  | "MANAGER"
  | "RECEPTIONIST"
  | "BARBER"
  | "FINANCE"
  | "STOCKIST";

export interface CreateUserInput {
  name: string;
  email: string;
  phone?: string;
  password: string;
  roleCodes: StaffRoleCode[];
}

export function listUsers() {
  return apiFetch<AuthUser[]>("/users");
}

export function createUser(input: CreateUserInput) {
  return apiFetch<AuthUser>("/users", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getMe() {
  return apiFetch<AuthUser>("/users/me");
}
