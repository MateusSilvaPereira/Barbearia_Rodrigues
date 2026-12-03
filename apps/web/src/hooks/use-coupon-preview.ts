import { useState } from "react";
import { previewCoupon } from "@/lib/api/coupons";
import { ApiError } from "@/lib/api-client";

interface AppliedCoupon {
  code: string;
  discountAmount: number;
  subtotal: number;
}

/**
 * Estado de "aplicar um cupom" compartilhado pelos diálogos de venda (PDV e faturamento de
 * comanda): digitar o código, validar contra o subtotal atual e invalidar automaticamente se o
 * subtotal mudar depois (item adicionado/removido) — sem isso o desconto mostrado ficaria
 * desatualizado em relação ao que o backend realmente vai calcular na hora de salvar a venda.
 *
 * A invalidação é um valor derivado durante a renderização (compara `appliedRaw.subtotal` com o
 * `subtotal` atual), não um `useEffect` corrigindo o estado depois do fato.
 */
export function useCouponPreview(subtotal: number) {
  const [code, setCodeState] = useState("");
  const [appliedRaw, setAppliedRaw] = useState<AppliedCoupon | null>(null);
  const [error, setError] = useState("");

  const applied = appliedRaw && appliedRaw.subtotal === subtotal ? appliedRaw : null;

  function setCode(value: string) {
    setCodeState(value.toUpperCase());
    setAppliedRaw(null);
    setError("");
  }

  async function apply() {
    if (!code) return;
    try {
      const preview = await previewCoupon(code, subtotal);
      setAppliedRaw({ code, discountAmount: Number(preview.discountAmount), subtotal });
      setError("");
    } catch (err) {
      setAppliedRaw(null);
      setError(err instanceof ApiError ? err.message : "Cupom inválido");
    }
  }

  function reset() {
    setCodeState("");
    setAppliedRaw(null);
    setError("");
  }

  return { code, setCode, applied, error, apply, reset, discountAmount: applied?.discountAmount ?? 0 };
}
