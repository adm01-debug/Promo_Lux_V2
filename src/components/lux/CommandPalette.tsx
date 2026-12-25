import { useCallback, useEffect, useState } from "react";
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator,
} from "@/components/ui/command";
import { Building2, Users, Workflow, MapPin, Mail, Target, Clock, Plus, Loader2 } from "lucide-react";
import { View } from "@/hooks/useNavigationHistory";
import { RecentView } from "@/hooks/useRecentViews";
import { db } from "@/integrations/supabase/withOrg";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { useQuery } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { VIEW_LABELS, sections, helpItems } from "./command-palette/commandPaletteData";
import { filtroOuPorTexto } from "./companies/companyListFilters";
import { pedirAcaoDeAtalho } from "@/lib/acaoDeAtalho";
import { VIEW_PERMISSION } from "./layout/nav-items";
import { usePermissions } from "@/hooks/usePermissions";

interface CommandPaletteProps {
  onNavigate: (view: View) => void;
  recentViews?: RecentView[];
}

interface QuickAction {
  id: string;
  label: string;
  icon: React.ElementType;
  action: () => void;
}

export const CommandPalette = ({ onNavigate, recentViews = [] }: CommandPaletteProps) => {
  const [open, setOpen] = useState(false);
  const { activeOrgId } = useActiveOrganization();
  const { can } = usePermissions();

  // Etapa 160: a paleta lista as mesmas views da barra lateral, então aplica o
  // mesmo filtro. Sem isto a view escondida no menu continuava a um Ctrl+K de
  // distância, e terminava em "Acesso restrito".
  const podeVer = (id: View) => {
    const exigido = VIEW_PERMISSION[id];
    return !exigido || can(exigido.entity, exigido.action);
  };

  // Fechar limpa a busca; abrir pode trazer o texto já digitado no campo do
  // topo do cabeçalho (A-090) — antes esse texto era descartado.
  const [search, setSearch] = useState("");
  const mudarAbertura = useCallback((aberto: boolean) => {
    setOpen(aberto);
    if (!aberto) setSearch("");
  }, []);

  // A busca vai ao servidor; sem atraso sairia uma consulta por tecla.
  const [termo, setTermo] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setTermo(search.trim()), 250);
    return () => clearTimeout(id);
  }, [search]);
  const buscaValida = termo.length >= 2;
  const recentesVisiveis = recentViews.filter((rv) => podeVer(rv.id));
  const secoesVisiveis = sections
    .map((secao) => ({ ...secao, items: secao.items.filter((item) => podeVer(item.id)) }))
    .filter((secao) => secao.items.length > 0);

  // A-090: antes a paleta baixava as 100 empresas de maior nota e filtrava em
  // memória — empresa de nota baixa nunca aparecia. Agora o termo digitado
  // vira filtro no servidor, sobre a base inteira da organização.
  const { data: companies = [], isLoading: companiesLoading, isError: companiesError } = useQuery({
    queryKey: ["command-palette-companies", activeOrgId, termo],
    queryFn: async () => {
      const { data, error } = await db
        .from("companies")
        .select("id, name, sector, location, ipc_score")
        .or(filtroOuPorTexto(["name", "sector", "location"], termo))
        .order("ipc_score", { ascending: false })
        .limit(5);
      if (error) throw error;
      return data ?? [];
    },
    enabled: open && !!activeOrgId && buscaValida,
    staleTime: 30_000,
  });

  const { data: stakeholders = [], isError: stakeholdersError } = useQuery({
    queryKey: ["command-palette-stakeholders", activeOrgId, termo],
    queryFn: async () => {
      const { data, error } = await db
        .from("stakeholders")
        .select("id, full_name, role, company_id, email")
        .or(filtroOuPorTexto(["full_name", "role", "email"], termo))
        .order("created_at", { ascending: false })
        .limit(5);
      if (error) throw error;
      return data ?? [];
    },
    enabled: open && !!activeOrgId && buscaValida,
    staleTime: 30_000,
  });

  const { data: workflows = [], isError: workflowsError } = useQuery({
    queryKey: ["command-palette-workflows", activeOrgId, termo],
    queryFn: async () => {
      const { data, error } = await db
        .from("workflows")
        .select("id, name, status, description")
        .or(filtroOuPorTexto(["name", "description"], termo))
        .order("created_at", { ascending: false })
        .limit(5);
      if (error) throw error;
      return data ?? [];
    },
    enabled: open && !!activeOrgId && buscaValida,
    staleTime: 30_000,
  });

  // A-090: "Criar X" trocava de tela e mostrava um aviso; o formulário ficava
  // fechado e o usuário tinha de achar o botão. Agora o pedido viaja junto e a
  // tela de destino abre o formulário ao montar.
  const abrirFormulario = (view: View) => {
    pedirAcaoDeAtalho({ view, acao: "novo" });
    onNavigate(view);
  };

  const quickActions: QuickAction[] = [
    { id: "new-workflow", label: "Criar Workflow", icon: Workflow, action: () => abrirFormulario("workflows") },
    { id: "new-campaign", label: "Nova Campanha", icon: Mail, action: () => abrirFormulario("campaigns") },
    { id: "new-scrape", label: "Nova Raspagem Google Maps", icon: MapPin, action: () => abrirFormulario("gmaps") },
    { id: "configure-ipc", label: "Configurar IPC", icon: Target, action: () => { onNavigate("icp"); } },
  ];

  useEffect(() => {
    // Comparação case-insensitive: Shift+Ctrl+K (ou Caps Lock ligado) entrega
    // e.key === "K", que o `=== "k"` estrito perdia — atalho parava de abrir.
    const down = (e: KeyboardEvent) => { if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); mudarAbertura(!open); } };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [mudarAbertura, open]);

  // O campo de busca do cabeçalho manda o texto digitado para cá (A-090).
  useEffect(() => {
    const abrir = (e: Event) => {
      const texto = (e as CustomEvent<{ texto?: string }>).detail?.texto ?? "";
      setOpen(true);
      setSearch(texto);
    };
    window.addEventListener("lux:abrir-paleta", abrir);
    return () => window.removeEventListener("lux:abrir-paleta", abrir);
  }, []);


  const searchFailed = companiesError || stakeholdersError || workflowsError;

  const handleSelect = (view: View) => { onNavigate(view); mudarAbertura(false); };
  const handleAction = (action: () => void) => { action(); mudarAbertura(false); };

  return (
    <CommandDialog open={open} onOpenChange={mudarAbertura}>
      <CommandInput placeholder="Buscar seções, empresas, ações..." value={search} onValueChange={setSearch} />
      <CommandList className="max-h-[400px]">
        <CommandEmpty>
          <div className="flex flex-col items-center gap-2 py-6">
            <p className="text-sm text-muted-foreground">
              {searchFailed
                ? "Não foi possível buscar agora — a lista pode estar incompleta."
                : "Nenhum resultado encontrado."}
            </p>
          </div>
        </CommandEmpty>

        <CommandGroup heading="Ações Rápidas">
          {quickActions.map((action) => (
            <CommandItem key={action.id} value={`ação ${action.label}`} onSelect={() => handleAction(action.action)} className="cursor-pointer">
              <Plus className="mr-2 h-4 w-4 text-primary" /><span>{action.label}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandSeparator />

        {companies.length > 0 && (
          <>
            <CommandGroup heading="Empresas encontradas">
              {companies.map((company) => (
                <CommandItem key={company.id} value={`empresa ${company.name} ${company.sector ?? ""} ${company.location ?? ""}`} onSelect={() => { pedirAcaoDeAtalho({ view: "companies", acao: "abrir", dados: { id: company.id } }); onNavigate("companies"); mudarAbertura(false); }} className="cursor-pointer">
                  <Building2 className="mr-2 h-4 w-4 text-muted-foreground" />
                  <div className="flex flex-col"><span className="text-sm">{company.name}</span><span className="text-[10px] text-muted-foreground">{[company.sector, company.location, company.ipc_score ? `Score: ${company.ipc_score}` : null].filter(Boolean).join(" • ")}</span></div>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        {stakeholders.length > 0 && (
          <>
            <CommandGroup heading="Stakeholders encontrados">
              {stakeholders.map((s) => (
                <CommandItem key={s.id} value={`stakeholder ${s.full_name} ${s.role ?? ""} ${s.email ?? ""}`} onSelect={() => { pedirAcaoDeAtalho({ view: "stakeholders", acao: "abrir", dados: { id: s.id } }); onNavigate("stakeholders"); mudarAbertura(false); }} className="cursor-pointer">
                  <Users className="mr-2 h-4 w-4 text-muted-foreground" />
                  <div className="flex flex-col"><span className="text-sm">{s.full_name}</span><span className="text-[10px] text-muted-foreground">{[s.role, s.email].filter(Boolean).join(" • ")}</span></div>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        {workflows.length > 0 && (
          <>
            <CommandGroup heading="Workflows encontrados">
              {workflows.map((w) => (
                <CommandItem key={w.id} value={`workflow ${w.name} ${w.description ?? ""}`} onSelect={() => { pedirAcaoDeAtalho({ view: "workflows", acao: "abrir", dados: { id: w.id } }); onNavigate("workflows"); mudarAbertura(false); }} className="cursor-pointer">
                  <Workflow className="mr-2 h-4 w-4 text-muted-foreground" />
                  <div className="flex flex-col"><span className="text-sm">{w.name}</span><span className="text-[10px] text-muted-foreground">{[w.status, w.description?.slice(0, 40)].filter(Boolean).join(" • ")}</span></div>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        {companiesLoading && search.length >= 2 && (
          <div className="py-3 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
            <Loader2 className="h-3 w-3 animate-spin" /> Buscando...
          </div>
        )}

        {recentesVisiveis.length > 0 && (
          <>
            <CommandGroup heading="Recentes">
              {recentesVisiveis.map((rv) => (
                <CommandItem key={rv.id} value={`recente ${VIEW_LABELS[rv.id]}`} onSelect={() => handleSelect(rv.id)} className="cursor-pointer">
                  <Clock className="mr-2 h-4 w-4 text-muted-foreground" /><span>{VIEW_LABELS[rv.id]}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        {secoesVisiveis.map((section, i) => (
          <div key={section.label}>
            {i > 0 && <CommandSeparator />}
            <CommandGroup heading={section.label}>
              {section.items.map((item) => (
                <CommandItem key={item.id} value={item.label} onSelect={() => handleSelect(item.id)} className="cursor-pointer">
                  <item.icon className="mr-2 h-4 w-4 text-muted-foreground" /><span>{item.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </div>
        ))}
        
        <CommandSeparator />
        <CommandGroup heading="Ajuda e Suporte">
          {helpItems.map((item) => (
            <CommandItem key={item.id} value={`ajuda ${item.label}`} onSelect={() => handleAction(item.action)} className="cursor-pointer">
              <item.icon className="mr-2 h-4 w-4 text-muted-foreground" /><span>{item.label}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
      <div className="border-t border-border/50 px-3 py-2 flex items-center justify-between text-[10px] text-muted-foreground/60">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 rounded bg-muted/50 border border-border/50 font-mono">↑↓</kbd> navegar</span>
          <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 rounded bg-muted/50 border border-border/50 font-mono">↵</kbd> selecionar</span>
          <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 rounded bg-muted/50 border border-border/50 font-mono">esc</kbd> fechar</span>
        </div>
      </div>
    </CommandDialog>
  );
};
