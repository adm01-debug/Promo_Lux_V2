import { useState } from "react";
import { AlertTriangle, Building2, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isValidCnpj, normalizeCnpj } from "@/lib/cnpj";

/**
 * E101 (G02-D8) — aviso da ficha da empresa sem CNPJ.
 *
 * Por que existe: a rotina diaria de enriquecimento so recoloca na fila a
 * empresa que tem CNPJ de 14 digitos. Empresa sem CNPJ nao tinha nenhum
 * caminho dentro do produto para ser completada -- e por isso nunca entrava no
 * rodizio de carteira, sem ninguem notar.
 *
 * Nao adivinha: o CNPJ e digitado por uma pessoa e conferido pelos digitos
 * verificadores antes de salvar (a spec proibe deduzir pelo nome). Quem salva
 * e o pai, que ja conhece o caminho de gravacao com controle de versao e o
 * enriquecimento.
 */
interface AvisoSemCnpjProps {
  companyName: string;
  /** Recebe o CNPJ ja sem pontuacao. Deve lancar para exibir o erro. */
  onSalvar: (cnpj: string) => Promise<void>;
}

const CAIXA = "bg-warning/20 text-warning-text border-warning/30";

export function AvisoSemCnpj({ companyName, onSalvar }: AvisoSemCnpjProps) {
  const [abrindo, setAbrindo] = useState(false);
  const [cnpj, setCnpj] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const limpo = normalizeCnpj(cnpj);
  const completo = limpo.length === 14;

  const salvar = async () => {
    if (!isValidCnpj(limpo)) {
      setErro("Este CNPJ não é válido. Confira os 14 números.");
      return;
    }
    setErro(null);
    setSalvando(true);
    try {
      await onSalvar(limpo);
      setAbrindo(false);
      setCnpj("");
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível salvar o CNPJ.");
    } finally {
      setSalvando(false);
    }
  };

  if (!abrindo) {
    return (
      <div role="status" className={`mt-3 flex flex-wrap items-center gap-2 rounded-md border px-3 py-2 text-xs ${CAIXA}`}>
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        <span className="flex-1 min-w-[12rem]">
          {companyName} está sem CNPJ. Enquanto isso, ela não recebe enriquecimento automático nem entra no
          rodízio de carteira.
        </span>
        <Button
          size="sm"
          variant="outline"
          className="h-6 text-[11px]"
          onClick={() => setAbrindo(true)}
        >
          <Building2 className="h-3 w-3 mr-1" />
          Informar CNPJ
        </Button>
      </div>
    );
  }

  return (
    <div role="group" aria-label="Informar o CNPJ da empresa" className={`mt-3 space-y-2 rounded-md border px-3 py-2 ${CAIXA}`}>
      <label htmlFor="cnpj-da-empresa" className="block text-xs font-medium">
        CNPJ de {companyName}
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          id="cnpj-da-empresa"
          autoFocus
          inputMode="numeric"
          placeholder="00.000.000/0000-00"
          value={cnpj}
          onChange={(e) => { setCnpj(e.target.value); setErro(null); }}
          onKeyDown={(e) => { if (e.key === "Enter") void salvar(); }}
          aria-invalid={!!erro}
          aria-describedby={erro ? "cnpj-da-empresa-erro" : undefined}
          className="h-7 w-44 font-mono text-xs"
        />
        <Button size="sm" className="h-7 text-[11px]" onClick={() => void salvar()} disabled={salvando || !completo}>
          {salvando ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Check className="h-3 w-3 mr-1" />}
          Salvar e enriquecer
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="h-7 text-[11px]"
          onClick={() => { setAbrindo(false); setCnpj(""); setErro(null); }}
          disabled={salvando}
        >
          Cancelar
        </Button>
      </div>
      {erro && (
        <p id="cnpj-da-empresa-erro" role="alert" className="text-[11px] text-destructive">
          {erro}
        </p>
      )}
    </div>
  );
}