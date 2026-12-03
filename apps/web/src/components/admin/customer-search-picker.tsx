"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useCustomers } from "@/hooks/use-customers";

interface CustomerSearchPickerProps {
  selectedId: string | null;
  onSelect: (customerId: string | null) => void;
  placeholder?: string;
}

/** Busca por nome/telefone com lista de resultados — compartilhado pelos fluxos de fidelidade e venda de pacotes. */
export function CustomerSearchPicker({
  selectedId,
  onSelect,
  placeholder = "Buscar cliente por nome ou telefone",
}: CustomerSearchPickerProps) {
  const [search, setSearch] = useState("");
  const { data: customers } = useCustomers({ search: search || undefined });

  function handleChange(value: string) {
    setSearch(value);
    if (selectedId) onSelect(null);
  }

  function handlePick(id: string, name: string) {
    setSearch(name);
    onSelect(id);
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
        <Input
          placeholder={placeholder}
          className="pl-8"
          value={search}
          onChange={(e) => handleChange(e.target.value)}
        />
      </div>
      {search && !selectedId && (
        <div className="max-h-40 divide-y divide-border overflow-y-auto rounded-lg border border-border">
          {customers?.slice(0, 5).map((c) => (
            <button
              key={c.id}
              type="button"
              className="block w-full px-3 py-2 text-left text-sm hover:bg-muted"
              onClick={() => handlePick(c.id, c.name)}
            >
              {c.name} <span className="text-muted-foreground">· {c.phone}</span>
            </button>
          ))}
          {customers?.length === 0 && (
            <p className="px-3 py-2 text-sm text-muted-foreground">Nenhum cliente encontrado.</p>
          )}
        </div>
      )}
    </div>
  );
}
