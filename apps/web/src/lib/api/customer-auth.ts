import { apiFetch } from "@/lib/api-client";
import type { LoginResponse } from "@/lib/api/auth";

export function customerRegister(input: { name: string; phone: string; email?: string; password: string }) {
  return apiFetch<LoginResponse>("/auth/customer/register", {
    method: "POST",
    body: JSON.stringify(input),
    auth: false,
  });
}

export function customerLogin(phone: string, password: string) {
  return apiFetch<LoginResponse>("/auth/customer/login", {
    method: "POST",
    body: JSON.stringify({ phone, password }),
    auth: false,
  });
}
