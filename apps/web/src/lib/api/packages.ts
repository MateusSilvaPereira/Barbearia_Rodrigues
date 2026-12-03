import { apiFetch } from "@/lib/api-client";

export interface PackageItem {
  id: string;
  serviceId: string;
  quantityIncluded: number;
  service: { id: string; name: string };
}

export interface ServicePackage {
  id: string;
  name: string;
  description: string | null;
  price: string;
  validityDays: number;
  active: boolean;
  items: PackageItem[];
}

export interface CustomerPackageBalance {
  id: string;
  customerId: string;
  packageId: string;
  purchasedAt: string;
  expiresAt: string | null;
  usesRemaining: number;
  package: { name: string };
}

export function listPackages(active?: boolean) {
  const qs = active === undefined ? "" : `?active=${active}`;
  return apiFetch<ServicePackage[]>(`/packages${qs}`);
}

export function createPackage(input: {
  name: string;
  description?: string | null;
  price: number;
  validityDays: number;
  items: { serviceId: string; quantityIncluded: number }[];
}) {
  return apiFetch<ServicePackage>("/packages", { method: "POST", body: JSON.stringify(input) });
}

export function updatePackage(id: string, input: Partial<Parameters<typeof createPackage>[0]> & { active?: boolean }) {
  return apiFetch<ServicePackage>(`/packages/${id}`, { method: "PATCH", body: JSON.stringify(input) });
}

export function sellPackage(
  id: string,
  input: { customerId: string; payments: { paymentMethodId: string; amount: number; installments?: number }[] },
) {
  return apiFetch(`/packages/${id}/sell`, { method: "POST", body: JSON.stringify(input) });
}

export function listCustomerPackageBalances(customerId: string) {
  return apiFetch<CustomerPackageBalance[]>(`/customers/${customerId}/package-balances`);
}

export function consumePackageBalance(id: string) {
  return apiFetch<CustomerPackageBalance>(`/package-balances/${id}/consume`, { method: "PATCH" });
}
