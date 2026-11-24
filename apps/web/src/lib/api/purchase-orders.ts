import { apiFetch } from "@/lib/api-client";

export interface PurchaseOrderItem {
  id: string;
  quantity: string;
  unitCost: string;
  receivedQuantity: string;
  product: { id: string; name: string; unit: string };
}

export interface PurchaseOrder {
  id: string;
  status: "DRAFT" | "ORDERED" | "PARTIALLY_RECEIVED" | "RECEIVED" | "CANCELLED";
  orderedAt: string | null;
  receivedAt: string | null;
  discount: string;
  freight: string;
  totalCost: string;
  notes: string | null;
  createdAt: string;
  supplier: { id: string; name: string };
  createdBy: { name: string };
  items: PurchaseOrderItem[];
}

export interface CreatePurchaseOrderInput {
  supplierId: string;
  items: { productId: string; quantity: number; unitCost: number }[];
  discount?: number;
  freight?: number;
  notes?: string;
}

export function listPurchaseOrders(status?: string) {
  return apiFetch<PurchaseOrder[]>(`/purchase-orders${status ? `?status=${status}` : ""}`);
}

export function getPurchaseOrder(id: string) {
  return apiFetch<PurchaseOrder>(`/purchase-orders/${id}`);
}

export function createPurchaseOrder(input: CreatePurchaseOrderInput) {
  return apiFetch<PurchaseOrder>("/purchase-orders", { method: "POST", body: JSON.stringify(input) });
}

export function confirmPurchaseOrder(id: string) {
  return apiFetch<PurchaseOrder>(`/purchase-orders/${id}/confirm`, { method: "PATCH" });
}

export function cancelPurchaseOrder(id: string) {
  return apiFetch<PurchaseOrder>(`/purchase-orders/${id}/cancel`, { method: "PATCH" });
}

export function receivePurchaseOrder(id: string, items: { itemId: string; receivedQuantity: number }[]) {
  return apiFetch<PurchaseOrder>(`/purchase-orders/${id}/receive`, {
    method: "POST",
    body: JSON.stringify({ items }),
  });
}
