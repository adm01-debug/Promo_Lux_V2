import { useMemo, useState } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { DataError } from "@/components/lux/DataError";
import { EmptyState } from "@/components/lux/EmptyState";
import {
  CAMPAIGN_MESSAGES_LIMIT,
  useCampaignMessages,
  type CampaignMessageRow,
} from "@/hooks/useCampaignMessages";
import { Download, Inbox, Loader2, RefreshCw, Search } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";
import { sanitizeCell } from "@/lib/exportCSV";
import { registrarExportacao } from "@/lib/registrarExportacao";
import { avisarExportacaoDesligada, exportacaoLiberada } from "@/lib/registroDeExportacao";

interface CampaignMessagesDrawerProps {
  campaign: Tables<"campaigns"> | null;
  onClose: () => void;
}

type Filtro = "todos" | "sent" | "failed" | "sending";

const rotuloStatus: Record<string, string> = {
  sent: "Enviado",
  failed: "Falhou",
  sending: "Em envio",
};

/** G9: rotulo curto do canal gravado no registro. */
const rotuloCanal: Record<string, string> = {
  email: "E-mail",
  whatsapp: "WhatsApp",
  sms: "SMS",
};
const corStatus: Record<string, string> = {
  sent: "bg-success/20 text-success border-success/30",
  failed: "bg-destructive/20 text-destructive border-destructive/30",
  sending: "bg-warning/20 text-warning border-warning/30",
};

const FILTROS: { valor: Filtro; rotulo: string }[] = [
  { valor: "todos", rotulo: "Todos" },
  { valor: "sent", rotulo: "Enviados" },
  { valor: "failed", rotulo: "Falhas" },
  { valor: "sending", rotulo: "Em envio" },
];

function dataHora(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

/** Rotulo da etapa vem da propria sequencia da campanha ("Email inicial", "Follow-up"). */
function rotuloDaEtapa(sequence: unknown, stepIndex: number): string | null {
  if (!Array.isArray(sequence)) return null;
  const passo = sequence[stepIndex];
  if (!passo || typeof passo !== "object") return null;
  const rotulo = (passo as { label?: unknown }).label;
  return typeof rotulo === "string" && rotulo.trim() ? rotulo : null;
}

function csv(linhas: CampaignMessageRow[]): string {
  const cabecalho = ["Status", "Canal", "Etapa", "Assunto", "Destinatario", "E-mail", "Enviado em", "Erro", "Provedor"];
  // E050: neutraliza formula antes de escapar as aspas — assunto e erro vem
  // de fora e abrem a planilha como formula se comecarem com =, +, -, @.
  const celula = (v: string) => `"${sanitizeCell(v).replace(/"/g, '""')}"`;
  const corpo = linhas.map((m) =>
    [
      rotuloStatus[m.delivery_status ?? ""] ?? m.delivery_status ?? "",
      rotuloCanal[m.channel] ?? m.channel,
      String(m.step_index + 1),
      m.subject ?? "",
      m.campaign_recipients?.full_name ?? "",
      m.campaign_recipients?.email ?? "",
      dataHora(m.sent_at),
      m.send_error ?? "",
      m.provider ?? "",
    ]
      .map(celula)
      .join(";"),
  );
  // BOM para o Excel abrir os acentos corretamente.
  return "\uFEFF" + [cabecalho.map(celula).join(";"), ...corpo].join("\r\n");
}

/**
 * O que saiu de fato nesta campanha: uma linha por destinatario e etapa, com o
 * status de entrega e o motivo da falha. `campaign_messages` nao tinha tela —
 * quando um disparo falhava a meio caminho so o numero "Enviados" do card
 * mudava, sem dizer quem recebeu o que nem por que alguem ficou de fora.
 */
export function CampaignMessagesDrawer({ campaign, onClose }: CampaignMessagesDrawerProps) {
  const campaignId = campaign?.id ?? null;
  const { data: mensagens = [], isLoading, error, refetch, isFetching } = useCampaignMessages(campaignId);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [busca, setBusca] = useState("");

  const contagem = useMemo(() => {
    const base = { sent: 0, failed: 0, sending: 0, outros: 0 };
    for (const m of mensagens) {
      const s = m.delivery_status;
      if (s === "sent" || s === "failed" || s === "sending") base[s] += 1;
      else base.outros += 1;
    }
    return base;
  }, [mensagens]);

  const visiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return mensagens.filter((m) => {
      if (filtro !== "todos" && m.delivery_status !== filtro) return false;
      if (!termo) return true;
      const alvo = [
        m.subject ?? "",
        m.campaign_recipients?.email ?? "",
        m.campaign_recipients?.full_name ?? "",
        m.send_error ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return alvo.includes(termo);
    });
  }, [mensagens, filtro, busca]);

  const baixar = () => {
    if (!exportacaoLiberada("mensagens-de-campanha")) {
      avisarExportacaoDesligada();
      return;
    }
    const conteudo = csv(visiveis);
    const blob = new Blob([conteudo], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `mensagens-${(campaign?.name ?? "campanha").replace(/[^\w.-]+/g, "-").toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    registrarExportacao("mensagens-de-campanha", visiveis.length);
  };

  return (
    <Sheet open={!!campaign} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Inbox className="h-4 w-4" /> E-mails enviados
          </SheetTitle>
          <SheetDescription>
            {campaign?.name} — uma linha por destinatário e etapa, com o status de entrega.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Badge variant="outline" className={`text-[10px] ${corStatus.sent}`}>{contagem.sent} enviado(s)</Badge>
          <Badge variant="outline" className={`text-[10px] ${corStatus.failed}`}>{contagem.failed} falha(s)</Badge>
          <Badge variant="outline" className={`text-[10px] ${corStatus.sending}`}>{contagem.sending} em envio</Badge>
          <div className="ml-auto flex gap-2">
            <Button size="sm" variant="outline" className="gap-1 h-8 text-xs" onClick={() => refetch()} disabled={isFetching}>
              {isFetching ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />} Atualizar
            </Button>
            <Button size="sm" variant="outline" className="gap-1 h-8 text-xs" onClick={baixar} disabled={visiveis.length === 0}>
              <Download className="h-3 w-3" /> CSV
            </Button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[180px] flex-1">
            <Search className="absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por assunto, e-mail ou erro"
              className="h-8 pl-7 text-xs"
              aria-label="Buscar mensagens"
            />
          </div>
          {FILTROS.map((f) => (
            <Button
              key={f.valor}
              size="sm"
              variant={filtro === f.valor ? "default" : "outline"}
              className="h-8 text-xs"
              onClick={() => setFiltro(f.valor)}
            >
              {f.rotulo}
            </Button>
          ))}
        </div>

        <div className="mt-4">
          {error ? (
            <DataError message={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />
          ) : isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : mensagens.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="Nenhum e-mail enviado"
              description="Os envios aparecem aqui assim que a campanha disparar — um registro por destinatário e etapa."
            />
          ) : visiveis.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Nenhuma mensagem com esse filtro.</p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {visiveis.map((m) => (
                <li key={m.id} className="space-y-1 px-3 py-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm text-foreground">
                        {m.campaign_recipients?.full_name || m.campaign_recipients?.email || "Destinatário removido"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {m.campaign_recipients?.email ?? m.recipient_id}
                      </p>
                    </div>
                    <Badge variant="secondary" className="shrink-0 text-[10px]">
                      {rotuloCanal[m.channel] ?? m.channel}
                    </Badge>
                    <Badge variant="outline" className={`shrink-0 text-[10px] ${corStatus[m.delivery_status ?? ""] ?? ""}`}>
                      {rotuloStatus[m.delivery_status ?? ""] ?? m.delivery_status ?? "—"}
                    </Badge>
                  </div>
                  <p className="truncate text-xs text-foreground" title={m.subject ?? undefined}>
                    {m.subject || "(sem assunto)"}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-muted-foreground">
                    <span>Etapa {m.step_index + 1}{rotuloDaEtapa(campaign?.sequence, m.step_index) ? ` — ${rotuloDaEtapa(campaign?.sequence, m.step_index)}` : ""}</span>
                    <span>·</span>
                    <span>{dataHora(m.sent_at)}</span>
                    {m.provider && <><span>·</span><span>{m.provider}</span></>}
                  </div>
                  {m.send_error && (
                    <p className="rounded bg-destructive/10 px-2 py-1 text-[10px] text-destructive">{m.send_error}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
          {mensagens.length >= CAMPAIGN_MESSAGES_LIMIT && (
            <p className="mt-2 text-[10px] text-muted-foreground">
              Mostrando os {CAMPAIGN_MESSAGES_LIMIT} envios mais recentes.
            </p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}