import { useMemo, useState } from "react";
import {
  Building,
  Coins,
  Download,
  Loader2,
  Pencil,
  TrendingUp,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import {
  useCompanyFirmographics,
  useSalvarFirmographics,
  type CompanyFirmographics,
  type FirmographicsPatch,
} from "@/hooks/useCompanyFirmographics";
import { useCnpjEnrich } from "@/hooks/useCnpjEnrich";

const ESTAGIOS = [
  { valor: "bootstrap", rotulo: "Bootstrap" },
  { valor: "pre_seed", rotulo: "Pre-seed" },
  { valor: "seed", rotulo: "Seed" },
  { valor: "series_a", rotulo: "Series A" },
  { valor: "series_b", rotulo: "Series B" },
  { valor: "series_c", rotulo: "Series C+" },
  { valor: "growth", rotulo: "Growth / Private equity" },
  { valor: "ipo", rotulo: "IPO" },
  { valor: "nao_aplicavel", rotulo: "Nao se aplica" },
] as const;

interface FirmographicsPanelProps {
  companyId: string;
  /** `companies.cnpj` — usado para puxar o CNAE do enrich. */
  cnpj?: string | null;
}

interface Formulario {
  fundingStage: string;
  fundingTotal: string;
  lastFundingAt: string;
  headcount: string;
  headcountGrowth: string;
  parentCompany: string;
  cnaeCode: string;
  cnaeText: string;
}

const VAZIO: Formulario = {
  fundingStage: "desconhecido",
  fundingTotal: "",
  lastFundingAt: "",
  headcount: "",
  headcountGrowth: "",
  parentCompany: "",
  cnaeCode: "",
  cnaeText: "",
};

function deFirmographics(f: CompanyFirmographics | null): Formulario {
  if (!f) return VAZIO;
  return {
    fundingStage: f.funding_stage ?? "desconhecido",
    fundingTotal:
      f.funding_total_usd === null ? "" : String(f.funding_total_usd),
    lastFundingAt: f.last_funding_at ?? "",
    headcount: f.headcount === null ? "" : String(f.headcount),
    headcountGrowth:
      f.headcount_growth_pct === null ? "" : String(f.headcount_growth_pct),
    parentCompany: f.parent_company ?? "",
    cnaeCode: f.cnae_code ?? "",
    cnaeText: f.cnae_text ?? "",
  };
}

function numeroOuNulo(bruto: string): number | null {
  const limpo = bruto.trim();
  if (!limpo) return null;
  const n = Number(limpo.replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function formatarUsd(valor: number | null): string {
  if (valor === null) return "—";
  if (valor >= 1_000_000) return `US$ ${(valor / 1_000_000).toFixed(1)}M`;
  if (valor >= 1_000) return `US$ ${(valor / 1_000).toFixed(0)}k`;
  return `US$ ${valor}`;
}

function formatarData(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/**
 * Firmographics da empresa (gap D4): estagio e total de funding, ultima rodada,
 * headcount e crescimento, empresa-mae e CNAE. Edicao inline via dialog, com
 * CNAE opcionalmente puxado do `cnpj-enrich`.
 */
export const FirmographicsPanel = ({
  companyId,
  cnpj,
}: FirmographicsPanelProps) => {
  const { data, isLoading } = useCompanyFirmographics(companyId);
  const salvar = useSalvarFirmographics(companyId);
  const { enrich, status: statusEnrich } = useCnpjEnrich();

  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState<Formulario>(VAZIO);

  const cartoes = useMemo(() => {
    const estagio = ESTAGIOS.find((e) => e.valor === data?.funding_stage);
    const rodada = formatarData(data?.last_funding_at ?? null);
    const crescimento = data?.headcount_growth_pct;
    return [
      {
        chave: "funding",
        rotulo: "Funding",
        Icone: Coins,
        valor: formatarUsd(data?.funding_total_usd ?? null),
        detalhe: [estagio?.rotulo, rodada ? `ultima rodada ${rodada}` : null]
          .filter(Boolean)
          .join(" · "),
      },
      {
        chave: "headcount",
        rotulo: "Headcount",
        Icone: Users,
        valor:
          data?.headcount === null || data?.headcount === undefined
            ? "—"
            : String(data.headcount),
        detalhe:
          crescimento === null || crescimento === undefined
            ? ""
            : `${crescimento > 0 ? "+" : ""}${crescimento}% de crescimento`,
      },
      {
        chave: "parent",
        rotulo: "Empresa-mae",
        Icone: Building,
        valor: data?.parent_company ?? "—",
        detalhe: data?.parent_company ? "grupo economico" : "",
      },
      {
        chave: "cnae",
        rotulo: "CNAE principal",
        Icone: TrendingUp,
        valor: data?.cnae_code ?? "—",
        detalhe: data?.cnae_text ?? "",
      },
    ];
  }, [data]);

  const abrirEdicao = () => {
    setForm(deFirmographics(data ?? null));
    setAberto(true);
  };

  const buscarCnae = async () => {
    if (!cnpj) {
      toast({
        title: "Sem CNPJ cadastrado",
        description:
          "Preencha o CNPJ da empresa para buscar o CNAE automaticamente.",
        variant: "destructive",
      });
      return;
    }
    const resultado = await enrich(cnpj);
    if (!resultado) {
      toast({
        title: "Nao foi possivel consultar o CNPJ",
        description:
          "A base publica nao respondeu agora. Tente novamente em instantes.",
        variant: "destructive",
      });
      return;
    }
    setForm((atual) => ({
      ...atual,
      cnaeCode: resultado.cnae_code ?? atual.cnaeCode,
      cnaeText: resultado.cnae_text ?? atual.cnaeText,
    }));
    toast({
      title: "CNAE preenchido",
      description: "Confira os campos e salve.",
    });
  };

  const confirmar = async () => {
    const patch: FirmographicsPatch = {
      funding_stage:
        form.fundingStage === "desconhecido" ? null : form.fundingStage,
      funding_total_usd: numeroOuNulo(form.fundingTotal),
      last_funding_at: form.lastFundingAt.trim() || null,
      headcount: numeroOuNulo(form.headcount),
      headcount_growth_pct: numeroOuNulo(form.headcountGrowth),
      parent_company: form.parentCompany.trim() || null,
      cnae_code: form.cnaeCode.trim() || null,
      cnae_text: form.cnaeText.trim() || null,
    };
    try {
      const gravou = await salvar.mutateAsync(patch);
      if (!gravou) {
        toast({
          title: "Empresa foi atualizada por outra pessoa",
          description: "Os dados foram recarregados. Revise e salve de novo.",
          variant: "destructive",
        });
        setAberto(false);
        return;
      }
      toast({ title: "Firmographics atualizados" });
      setAberto(false);
    } catch (e) {
      toast({
        title: "Falha ao salvar firmographics",
        description: e instanceof Error ? e.message : String(e),
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Carregando
        firmographics…
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-foreground flex items-center gap-1.5">
          <Building className="h-3 w-3 text-primary" /> Firmographics
        </span>
        <Button
          size="sm"
          variant="ghost"
          className="h-7 text-[11px] gap-1.5 px-2"
          onClick={abrirEdicao}
        >
          <Pencil className="h-3 w-3" /> Editar
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {cartoes.map(({ chave, rotulo, Icone, valor, detalhe }) => (
          <div key={chave} className="glass rounded-lg p-2.5 space-y-0.5">
            <span className="text-[9px] uppercase tracking-widest text-muted-foreground">
              {rotulo}
            </span>
            <p className="text-xs font-medium text-foreground flex items-center gap-1">
              <Icone className="h-3 w-3 text-primary/70" />
              <span className="truncate">{valor}</span>
            </p>
            {detalhe && (
              <p className="text-[10px] text-muted-foreground truncate">
                {detalhe}
              </p>
            )}
          </div>
        ))}
      </div>

      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-sm">
              Firmographics da empresa
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-[11px]">Estagio da ultima rodada</Label>
                <Select
                  value={form.fundingStage}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, fundingStage: v }))
                  }
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="desconhecido">Nao informado</SelectItem>
                    {ESTAGIOS.map((e) => (
                      <SelectItem key={e.valor} value={e.valor}>
                        {e.rotulo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Total captado (US$)</Label>
                <Input
                  className="h-8 text-xs"
                  inputMode="decimal"
                  value={form.fundingTotal}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, fundingTotal: e.target.value }))
                  }
                  placeholder="5000000"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Data da ultima rodada</Label>
                <Input
                  className="h-8 text-xs"
                  type="date"
                  value={form.lastFundingAt}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, lastFundingAt: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Headcount</Label>
                <Input
                  className="h-8 text-xs"
                  inputMode="numeric"
                  value={form.headcount}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, headcount: e.target.value }))
                  }
                  placeholder="120"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">
                  Crescimento de headcount (%)
                </Label>
                <Input
                  className="h-8 text-xs"
                  inputMode="decimal"
                  value={form.headcountGrowth}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, headcountGrowth: e.target.value }))
                  }
                  placeholder="18"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Empresa-mae / grupo</Label>
                <Input
                  className="h-8 text-xs"
                  value={form.parentCompany}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, parentCompany: e.target.value }))
                  }
                  placeholder="Grupo XYZ"
                />
              </div>
            </div>

            <div className="flex items-end gap-2">
              <div className="space-y-1 flex-1">
                <Label className="text-[11px]">CNAE principal (codigo)</Label>
                <Input
                  className="h-8 text-xs font-mono"
                  value={form.cnaeCode}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, cnaeCode: e.target.value }))
                  }
                  placeholder="6201-5/01"
                />
              </div>
              <Button
                size="sm"
                variant="outline"
                className="h-8 text-[11px] gap-1.5"
                onClick={buscarCnae}
                disabled={
                  statusEnrich === "loading" || statusEnrich === "queued"
                }
              >
                {statusEnrich === "loading" || statusEnrich === "queued" ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Download className="h-3 w-3" />
                )}
                Buscar do CNPJ
              </Button>
            </div>
            <div className="space-y-1">
              <Label className="text-[11px]">CNAE principal (descricao)</Label>
              <Input
                className="h-8 text-xs"
                value={form.cnaeText}
                onChange={(e) =>
                  setForm((f) => ({ ...f, cnaeText: e.target.value }))
                }
                placeholder="Desenvolvimento de programas de computador"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <Badge variant="outline" className="text-[10px] mr-auto">
                dados do enrich sao sugestao; revisar antes de salvar
              </Badge>
              <Button
                size="sm"
                variant="ghost"
                className="text-xs"
                onClick={() => setAberto(false)}
              >
                Cancelar
              </Button>
              <Button
                size="sm"
                className="text-xs"
                onClick={confirmar}
                disabled={salvar.isPending}
              >
                {salvar.isPending && (
                  <Loader2 className="h-3 w-3 animate-spin mr-1.5" />
                )}
                Salvar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
