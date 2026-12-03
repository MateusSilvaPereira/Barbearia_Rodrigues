import {
  LayoutDashboard,
  CalendarDays,
  ClipboardList,
  Clock,
  Users,
  UserRound,
  Scissors,
  ShoppingCart,
  Package,
  Boxes,
  Truck,
  ShoppingBag,
  Landmark,
  Receipt,
  WalletCards,
  Percent,
  BarChart3,
  Megaphone,
  Star,
  UserCog,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  implemented: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard, implemented: true },
  { label: "Agenda", href: "/admin/agenda", icon: CalendarDays, implemented: true },
  { label: "Fila de Espera", href: "/admin/fila-espera", icon: Clock, implemented: true },
  { label: "Atendimentos", href: "/admin/atendimentos", icon: ClipboardList, implemented: true },
  { label: "Clientes", href: "/admin/clientes", icon: Users, implemented: true },
  { label: "Barbeiros", href: "/admin/barbeiros", icon: UserRound, implemented: true },
  { label: "Serviços", href: "/admin/servicos", icon: Scissors, implemented: true },
  { label: "Vendas", href: "/admin/vendas", icon: ShoppingCart, implemented: true },
  { label: "Produtos", href: "/admin/produtos", icon: Package, implemented: true },
  { label: "Estoque", href: "/admin/estoque", icon: Boxes, implemented: true },
  { label: "Fornecedores", href: "/admin/fornecedores", icon: Truck, implemented: true },
  { label: "Compras", href: "/admin/compras", icon: ShoppingBag, implemented: true },
  { label: "Financeiro", href: "/admin/financeiro", icon: Landmark, implemented: true },
  { label: "Despesas", href: "/admin/despesas", icon: Receipt, implemented: true },
  { label: "Caixa", href: "/admin/caixa", icon: WalletCards, implemented: true },
  { label: "Comissões", href: "/admin/comissoes", icon: Percent, implemented: true },
  { label: "Marketing", href: "/admin/marketing", icon: Megaphone, implemented: true },
  { label: "Relatórios", href: "/admin/relatorios", icon: BarChart3, implemented: false },
  { label: "Avaliações", href: "/admin/avaliacoes", icon: Star, implemented: false },
  { label: "Usuários", href: "/admin/usuarios", icon: UserCog, implemented: true },
  { label: "Configurações", href: "/admin/configuracoes", icon: Settings, implemented: true },
];

export const MOBILE_PRIMARY_ITEMS = NAV_ITEMS.filter((item) =>
  ["Dashboard", "Agenda", "Configurações"].includes(item.label),
);

export interface NavGroup {
  label: string;
  items: NavItem[];
}

function group(label: string, itemLabels: string[]): NavGroup {
  return {
    label,
    items: itemLabels
      .map((itemLabel) => NAV_ITEMS.find((item) => item.label === itemLabel))
      .filter((item): item is NavItem => !!item),
  };
}

/** Navegação da sidebar agrupada por tema, para um painel mais organizado e elegante. */
export const NAV_GROUPS: NavGroup[] = [
  group("Visão geral", ["Dashboard"]),
  group("Atendimento", ["Agenda", "Fila de Espera", "Atendimentos", "Clientes", "Barbeiros", "Serviços"]),
  group("Vendas & financeiro", ["Vendas", "Financeiro", "Despesas", "Caixa", "Comissões"]),
  group("Estoque", ["Produtos", "Estoque", "Fornecedores", "Compras"]),
  group("Marketing", ["Marketing"]),
  group("Administração", ["Usuários", "Configurações"]),
  group("Em breve", ["Relatórios", "Avaliações"]),
];
