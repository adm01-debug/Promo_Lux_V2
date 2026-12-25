import {
  Search,
  LayoutDashboard,
  Target,
  Workflow,
  Building2,
  BarChart3,
  Radar,
  Mail,
  Bot,
  MapPin,
  Globe,
  Users,
  Users2,
  Database,
  Settings,
  Kanban,
  Webhook,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Activity,
  Trash2,
  Gauge,
  Building,
  Truck,
  LifeBuoy,
  KeyRound,
} from "lucide-react";
import { View } from "@/hooks/useNavigationHistory";
import type { Action, Entity } from "@/lib/permissions";

interface NavItemBase {
  label: string;
  icon: React.ElementType;
  section?: string;
}

/** Item que abre uma view do registry (`/?view=<id>`). */
export interface NavViewItem extends NavItemBase {
  id: View;
}

/** Item que abre uma rota real do SPA, fora do registry de views. */
export interface NavLinkItem extends NavItemBase {
  path: string;
  /** Só aparece para administrador da organização ativa. */
  adminOnly?: boolean;
}

export type NavItem = NavViewItem | NavLinkItem;

/**
 * Ordem das views no `Alt+1` até `Alt+9`. Fonte única: o hook de atalho e a
 * legenda da barra lateral leem daqui, para o atalho exibido nunca divergir
 * do que a tecla faz.
 *
 * As 9 posicoes seguem `docs/FUNCIONALIDADES.md` (1 dashboard -> 9 Mapa de
 * Empresas, com Google Maps em 8). Configuracoes sai da sequencia e ganha
 * `Alt+,`, o atalho convencional de preferencias, sem disputar posicao.
 */
export const SHORTCUT_VIEWS: View[] = [
  "dashboard", "analytics", "icp", "companies", "intent",
  "stakeholders", "workflows", "gmaps", "map",
];

export const isNavLink = (item: NavItem): item is NavLinkItem => "path" in item;

/**
 * Etapa 160: permissão mínima para a view aparecer no menu, na barra lateral e
 * na paleta de comandos.
 *
 * A exigência é expressa na matriz (`src/lib/permissions.ts`, persistida em
 * `public.role_permissions`) e não num papel escrito à mão aqui — assim menu e
 * tela respondem à mesma fonte, e ajustar a matriz ajusta o menu.
 *
 * Só entra nesta lista a view que **já** recusa quem não tem a permissão, para
 * não esconder item que o usuário poderia usar. Esconder item não protege nada:
 * o portão real é a regra do banco (etapa 138).
 */
export const VIEW_PERMISSION: Partial<Record<View, { entity: Entity; action: Action }>> = {
  // IntegrationsView.tsx:25-27 — PermissionGate integrations/view.
  integrations: { entity: "integrations", action: "view" },
  // settings/RLSDiscoveryView.tsx:254-256 — PermissionGate integrations/view.
  "rls-discovery": { entity: "integrations", action: "view" },
  // OrgViolationsView.tsx:142 — `if (!isAdmin)` devolve "Acesso restrito".
  "org-violations": { entity: "audit_logs", action: "view" },
};

/** Requisito de permissão de um item de menu, ou `null` se não há. */
export const navRequirement = (item: NavItem) =>
  isNavLink(item) ? null : VIEW_PERMISSION[item.id] ?? null;

export const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, section: "Principal" },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "icp", label: "Configurar IPC", icon: Target, section: "Prospecção" },
  { id: "companies", label: "Empresas", icon: Building2 },
  { id: "intent", label: "Sinais de Intenção", icon: Radar },
  { id: "stakeholders", label: "Stakeholders", icon: Users },
  { id: "lusha", label: "Oráculo", icon: Search },
  { id: "espelho", label: "Fornecedores e Transportadoras", icon: Truck, section: "Cadastros" },
  { id: "deals", label: "Pipeline (Deals)", icon: Kanban, section: "Vendas" },
  { id: "workflows", label: "Workflows", icon: Workflow, section: "Automação" },
  { id: "gmaps", label: "Google Maps", icon: MapPin },
  { id: "scrape-results", label: "Resultados Raspagem", icon: Database },
  { id: "map", label: "Mapa de Empresas", icon: Globe },
  { id: "campaigns", label: "Campanhas", icon: Mail },
  { id: "suppressions", label: "Lista de Supressão", icon: ShieldOff },
  { id: "ai-agent", label: "Agente IA", icon: Bot },
  { id: "automations", label: "Automações (Tempo Real)", icon: Activity },
  { id: "organizations", label: "Workspaces", icon: Users2, section: "Sistema" },
  { path: "/admin/companies", label: "Empresas (Admin)", icon: Building, adminOnly: true },
  { path: "/admin/plataforma", label: "Plataforma (Admin)", icon: ShieldCheck, adminOnly: true },
  { path: "/settings/cnpj", label: "Enriquecimento por CNPJ", icon: KeyRound },
  { id: "integrations", label: "API & Webhooks", icon: Webhook },
  { id: "org-violations", label: "Violações de Org", icon: ShieldAlert },
  // E093 / A-103: RLS Discovery é ferramenta de engenharia, não item do dia a
  // dia; fica junto do console técnico, no grupo Laboratório.
  { id: "rls-discovery", label: "RLS Discovery", icon: ShieldCheck, section: "Laboratório" },
  { id: "monitoring", label: "Status do Sistema", icon: Activity },
  // A-102: duas telas diferentes com nome parecido. "Status do Sistema" é o
  // resumo que todo mundo vê; esta é o console técnico de ~29 abas, só admin.
  { path: "/monitoring", label: "Monitoramento Técnico", icon: Gauge, adminOnly: true },
  { id: "settings", label: "Configurações", icon: Settings },
  { id: "recycle-bin", label: "Lixeira", icon: Trash2 },
  { path: "/ajuda", label: "Central de Ajuda", icon: LifeBuoy },
];
