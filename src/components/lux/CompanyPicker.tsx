import { useMemo, useState } from "react";
import { Building2, Check, ChevronsUpDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { useQuery } from "@tanstack/react-query";
import { db } from "@/integrations/supabase/withOrg";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { useDemo } from "@/contexts/demo-context";
import { DEMO_COMPANIES_FULL } from "@/lib/demoData";
import { cn } from "@/lib/utils";

export type EmpresaEscolhida = { id: string | null; nome: string };

interface CompanyPickerProps {
  /** `company_id` da empresa vinculada (null quando o nome foi digitado). */
  empresaId: string | null;
  /** Rótulo exibido no gatilho — nome da empresa do CRM ou nome livre. */
  empresaNome: string;
  onEscolher: (escolha: EmpresaEscolhida) => void;
  /** Oferece "usar <termo> como nome" quando a empresa não está no CRM. */
  permitirTexto?: boolean;
  placeholder?: string;
  disabled?: boolean;
}

/**
 * Gap F9: seletor de empresa do CRM que grava o `company_id` da FK em vez de
 * só o nome em texto livre. A busca é local sobre as 200 primeiras empresas por
 * nome (`db` aplica o escopo de organização); o `cmdk` filtra o que foi digitado.
 */
export const CompanyPicker = ({
  empresaId,
  empresaNome,
  onEscolher,
  permitirTexto = false,
  placeholder = "Selecionar empresa",
  disabled = false,
}: CompanyPickerProps) => {
  const { isDemoMode } = useDemo();
  const { activeOrgId } = useActiveOrganization();
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");

  const { data: empresas = [], isLoading, isError } = useQuery({
    queryKey: ["company-picker", activeOrgId, isDemoMode],
    queryFn: async (): Promise<{ id: string; nome: string }[]> => {
      if (isDemoMode) return DEMO_COMPANIES_FULL.map((c) => ({ id: c.id, nome: c.name }));
      const { data, error } = await db.from("companies").select("id, name").order("name").limit(200);
      if (error) throw error;
      return (data ?? []).map((c) => ({ id: c.id, nome: c.name }));
    },
    enabled: isDemoMode || !!activeOrgId,
    staleTime: 60_000,
  });

  const termo = busca.trim();
  const podeUsarTexto = permitirTexto && termo.length > 0 && !empresas.some((e) => e.nome.toLowerCase() === termo.toLowerCase());
  const textoAtual = useMemo(() => empresaNome.trim(), [empresaNome]);

  return (
    <Popover open={aberto} onOpenChange={(v) => { setAberto(v); if (!v) setBusca(""); }}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={aberto}
          aria-label={textoAtual ? `Empresa: ${textoAtual}${empresaId ? " (vinculada ao CRM)" : " (texto livre)"}` : placeholder}
          disabled={disabled}
          className="h-9 w-full justify-between text-sm font-normal"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Building2 className={cn("h-4 w-4 shrink-0", empresaId ? "text-primary" : "text-muted-foreground")} />
            <span className={cn("truncate", !textoAtual && "text-muted-foreground")}>{textoAtual || placeholder}</span>
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] min-w-[260px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Buscar empresa do CRM..." value={busca} onValueChange={setBusca} />
          <CommandList className="max-h-64">
            {isLoading ? (
              <div className="flex items-center gap-2 px-3 py-4 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Carregando empresas...
              </div>
            ) : (
              <>
                <CommandEmpty>
                  <span className="text-xs text-muted-foreground">
                    {isError ? "Não foi possível carregar agora." : "Nenhuma empresa encontrada."}
                  </span>
                </CommandEmpty>
                <CommandGroup heading="Empresas do CRM">
                  {empresas.map((empresa) => (
                    <CommandItem
                      key={empresa.id}
                      value={empresa.nome}
                      onSelect={() => { onEscolher({ id: empresa.id, nome: empresa.nome }); setAberto(false); }}
                      className="cursor-pointer"
                    >
                      <Check className={cn("mr-2 h-4 w-4", empresa.id === empresaId ? "opacity-100 text-primary" : "opacity-0")} />
                      <span className="text-sm">{empresa.nome}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
                {podeUsarTexto && (
                  <CommandGroup heading="Fora do CRM">
                    <CommandItem value={`texto ${termo}`} onSelect={() => { onEscolher({ id: null, nome: termo }); setAberto(false); }} className="cursor-pointer">
                      <span className="text-sm">Usar "{termo}" como nome</span>
                    </CommandItem>
                  </CommandGroup>
                )}
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};