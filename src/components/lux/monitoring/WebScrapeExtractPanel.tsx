import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useFeatureFlag } from "@/hooks/useFeatureFlags";
import { useWebScrapeExtract } from "@/hooks/useWebScrape";
import { FLAG_EXTRACAO_IA, SCHEMA_PADRAO, lerSchema } from "./webScrapeExtract";

interface WebScrapeExtractPanelProps {
  taskId: string;
  /** extracted_json já gravado em web_scrape_results para esta tarefa. */
  extraidoSalvo: unknown;
}

/** Extração estruturada por IA de uma página já raspada (edge web-scrape-extract). */
export function WebScrapeExtractPanel({
  taskId,
  extraidoSalvo,
}: WebScrapeExtractPanelProps) {
  const habilitada = useFeatureFlag(FLAG_EXTRACAO_IA);
  const extract = useWebScrapeExtract();
  const [schemaTexto, setSchemaTexto] = useState(SCHEMA_PADRAO);
  const [instrucao, setInstrucao] = useState("");
  const [erroSchema, setErroSchema] = useState<string | null>(null);

  const extraido = extract.data?.extracted ?? extraidoSalvo ?? null;

  const extrair = () => {
    const lido = lerSchema(schemaTexto);
    if ("erro" in lido) {
      setErroSchema(lido.erro);
      return;
    }
    setErroSchema(null);
    extract.mutate({
      task_id: taskId,
      schema: lido.schema,
      ...(instrucao.trim() ? { instruction: instrucao.trim() } : {}),
    });
  };

  return (
    <div className="space-y-2 rounded-md border border-border/60 p-3">
      <div className="flex items-center gap-2 text-xs font-medium">
        <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        Extração estruturada por IA
      </div>

      {!habilitada ? (
        <p className="text-xs text-muted-foreground">
          Desligada nesta conta. Cada extração consome créditos do Gateway de
          IA; um administrador precisa ativar a opção{" "}
          <span className="font-mono">{FLAG_EXTRACAO_IA}</span>.
        </p>
      ) : (
        <>
          <div className="space-y-1">
            <Label htmlFor="extracao-schema" className="text-xs">
              Campos a extrair (JSON)
            </Label>
            <Textarea
              id="extracao-schema"
              value={schemaTexto}
              onChange={(e) => setSchemaTexto(e.target.value)}
              className="h-32 font-mono text-[11px]"
              aria-invalid={!!erroSchema}
            />
            {erroSchema && (
              <p role="alert" className="text-xs text-destructive">
                {erroSchema}
              </p>
            )}
          </div>
          <div className="space-y-1">
            <Label htmlFor="extracao-instrucao" className="text-xs">
              Instrução (opcional)
            </Label>
            <Input
              id="extracao-instrucao"
              value={instrucao}
              maxLength={1000}
              placeholder="Ex.: considere só os contatos comerciais"
              onChange={(e) => setInstrucao(e.target.value)}
            />
          </div>
          <Button
            size="sm"
            onClick={extrair}
            disabled={extract.isPending}
            className="gap-2"
          >
            {extract.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            Extrair com IA
          </Button>
          {extract.isError && (
            <p role="alert" className="text-xs text-destructive">
              {extract.error.message}
            </p>
          )}
        </>
      )}

      {extraido !== null && extraido !== undefined && (
        <div>
          <Label className="text-xs">Dados extraídos</Label>
          <Textarea
            readOnly
            aria-label="Dados extraídos"
            value={JSON.stringify(extraido, null, 2)}
            className="h-40 font-mono text-[11px]"
          />
        </div>
      )}

      {(extract.data?.descartados?.length ?? 0) > 0 && (
        <div role="status" className="space-y-1">
          <Label className="text-xs">
            Descartados ({extract.data?.descartados?.length}): fora do schema ou
            com tipo diferente do pedido
          </Label>
          <ul className="list-disc pl-4 text-[11px] text-muted-foreground">
            {extract.data?.descartados?.map((d) => (
              <li key={`${d.campo}-${d.motivo}`}>
                <span className="font-mono">{d.campo}</span> —{" "}
                {d.motivo === "fora_do_schema"
                  ? "não pedido no schema"
                  : `esperado ${d.esperado}, veio ${d.recebido}`}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
