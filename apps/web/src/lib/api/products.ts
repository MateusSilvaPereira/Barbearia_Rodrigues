import { apiFetch } from "@/lib/api-client";

export interface ProductCategory {
  id: string;
  name: string;
}

export interface Product {
  id: string;
  name: string;
  internalCode: string | null;
  barcode: string | null;
  categoryId: string | null;
  category: { name: string } | null;
  description: string | null;
  supplierId: string | null;
  supplier: { name: string } | null;
  costPrice: string;
  salePrice: string;
  currentStock: string;
  minStock: string;
  unit: string;
  location: string | null;
  active: boolean;
  lowStock: boolean;
}

export interface StockMovement {
  id: string;
  type: "IN" | "OUT" | "SALE" | "INTERNAL_USE" | "LOSS" | "DAMAGE" | "RETURN" | "ADJUSTMENT";
  quantity: string;
  reason: string | null;
  documentRef: string | null;
  createdAt: string;
  user: { name: string } | null;
}

export function listProductCategories() {
  return apiFetch<ProductCategory[]>("/product-categories");
}

export function createProductCategory(name: string) {
  return apiFetch<ProductCategory>("/product-categories", { method: "POST", body: JSON.stringify({ name }) });
}

export function listProducts(params: { includeInactive?: boolean; lowStock?: boolean; search?: string } = {}) {
  const query = new URLSearchParams();
  if (params.includeInactive) query.set("includeInactive", "true");
  if (params.lowStock) query.set("lowStock", "true");
  if (params.search) query.set("search", params.search);
  const qs = query.toString();
  return apiFetch<Product[]>(`/products${qs ? `?${qs}` : ""}`);
}

export function getProduct(id: string) {
  return apiFetch<Product>(`/products/${id}`);
}

export interface CreateProductInput {
  name: string;
  categoryId?: string;
  supplierId?: string;
  internalCode?: string;
  barcode?: string;
  costPrice: number;
  salePrice: number;
  minStock?: number;
  unit?: string;
  initialStock?: number;
}

export function createProduct(input: CreateProductInput) {
  return apiFetch<Product>("/products", { method: "POST", body: JSON.stringify(input) });
}

export function updateProduct(id: string, input: Partial<CreateProductInput> & { active?: boolean }) {
  return apiFetch<Product>(`/products/${id}`, { method: "PATCH", body: JSON.stringify(input) });
}

export function listStockMovements(productId: string) {
  return apiFetch<StockMovement[]>(`/products/${productId}/movements`);
}

export function addStockMovement(
  productId: string,
  input: { type: string; quantity: number; direction?: "IN" | "OUT"; reason?: string },
) {
  return apiFetch<Product>(`/products/${productId}/movements`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}
