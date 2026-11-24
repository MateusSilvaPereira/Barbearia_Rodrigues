import { apiFetch } from "@/lib/api-client";

export interface ExpenseCategory {
  id: string;
  name: string;
}

export interface Expense {
  id: string;
  description: string;
  amount: string;
  competenceDate: string;
  dueDate: string;
  paidAt: string | null;
  status: "PENDING" | "PAID" | "OVERDUE" | "CANCELLED";
  recurrence: "NONE" | "WEEKLY" | "MONTHLY" | "YEARLY";
  isOverdue: boolean;
  category: { name: string } | null;
  paymentMethod: { name: string } | null;
}

export function listExpenseCategories() {
  return apiFetch<ExpenseCategory[]>("/expense-categories");
}

export function createExpenseCategory(name: string) {
  return apiFetch<ExpenseCategory>("/expense-categories", { method: "POST", body: JSON.stringify({ name }) });
}

export function listExpenses(params: { status?: string } = {}) {
  const qs = params.status ? `?status=${params.status}` : "";
  return apiFetch<Expense[]>(`/expenses${qs}`);
}

export function createExpense(input: {
  categoryId?: string;
  description: string;
  amount: number;
  competenceDate: string;
  dueDate: string;
  recurrence?: Expense["recurrence"];
  notes?: string;
}) {
  return apiFetch<Expense>("/expenses", { method: "POST", body: JSON.stringify(input) });
}

export function payExpense(id: string, input: { paymentMethodId?: string; affectsCashRegister: boolean }) {
  return apiFetch<Expense>(`/expenses/${id}/pay`, { method: "POST", body: JSON.stringify(input) });
}

export function cancelExpense(id: string) {
  return apiFetch<Expense>(`/expenses/${id}/cancel`, { method: "PATCH", body: JSON.stringify({}) });
}
