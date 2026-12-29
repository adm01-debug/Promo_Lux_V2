import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  CheckCircle2,
  Clock,
  Download,
  Globe,
  History,
  Link2,
  Loader2,
  RotateCw,
  Settings2,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { type DMHistoryEntry, formatDurationMs } from "@/components/lux/lusha/historyUtils";

type Props = {
  dmHistory: DMHistoryEntry[];
  filteredHistory: DMHistoryEntry[];
  avgDurationByDomain: Map<string, number>;
  historyQ: string;
  setHistoryQ: (v: string) => void;
  historyStatus: "all" | DMHistoryEntry["status"];
  setHistoryStatus: (v: "all" | DMHistoryEntry["status"]) => void;
  historyFrom: string;
  setHistoryFrom: (v: string) => void;
  historyTo: string;
  setHistoryTo: (v: string) => void;
  filtrosAtivos: boolean;
  limparFiltros: () => void;
  exportHistoryCsv: () => void;
  autoRetryEnabled: boolean;
  setAutoRetryEnabled: (v: boolean) => void;
  autoRetryQueue: string[];
  browserNotifPermission: string;
  requestBrowserNotifPermission: () => void;
  onAbrirPreferencias: () => void;
  onLimparHistorico: () => void;
  onExcluirEntrada: (id: string) => void;
  onRetomar: (h: DMHistoryEntry) => void;
  onReprocessar: () => void;
  setDomain: (v: string) => void;
  setLinkedinCompanyUrl: (v: string) => void;
  setDomainError: (v: string | null) => void;
  setLinkedinError: (v: string | null) => void;
  buscaEmAndamento: boolean;
  rateLimitCountdown: number | null;
  highlightedHistoryId: string | null;
};

/**
 * Card com o histórico de buscas por domínio (filtros, exportação e ações por
 * entrada). Só apresentação: estado e persistência vivem no hook
 * `useHistoricoDeBuscas`.
 */
export function HistoricoDeBuscasCard({
  dmHistory,
  filteredHistory,
  avgDurationByDomain,
  historyQ,
  setHistoryQ,
  historyStatus,
  setHistoryStatus,
  historyFrom,
  setHistoryFrom,
  historyTo,
  setHistoryTo,
  filtrosAtivos,
  limparFiltros,
  exportHistoryCsv,
  autoRetryEnabled,
  setAutoRetryEnabled,
  autoRetryQueue,
  browserNotifPermission,
  requestBrowserNotifPermission,
  onAbrirPreferencias,
  onLimparHistorico,
  onExcluirEntrada,
  onRetomar,
  onReprocessar,
  setDomain,
  setLinkedinCompanyUrl,
  setDomainError,
  setLinkedinError,
  buscaEmAndamento,
  rateLimitCountdown,
  highlightedHistoryId,
}: Props) {
  const formatDuration = formatDurationMs;
  if (dmHistory.length === 0) return null;

  return (
    <div className="rounded-lg border border-border/50 bg-card/40">
    <div className="flex items-center justify-between px-3 py-2 border-b border-border/40">
      <div className="flex items-center gap-2 text-sm font-medium">
        <History className="h-4 w-4 text-muted-foreground" />
        Histórico de buscas{" "}
        <span className="text-xs text-muted-foreground font-normal">
          ({filteredHistory.length}/{dmHistory.length})
        </span>
      </div>
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer select-none">
          <Checkbox
            checked={autoRetryEnabled}
            onCheckedChange={(v) => setAutoRetryEnabled(v === true)}
            className="h-3.5 w-3.5"
          />
          Auto-retry de falhas
        </label>
        {browserNotifPermission !== "granted" && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={requestBrowserNotifPermission}
            className="h-7 text-xs text-muted-foreground hover:text-primary"
            title="Receber notificações do navegador quando buscas longas terminarem"
          >
            🔔 Ativar notificações
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onAbrirPreferencias}
          className="h-7 text-xs text-muted-foreground hover:text-primary"
          title="Preferências de notificações"
        >
          <Settings2 className="h-3 w-3 mr-1" /> Notificações
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={exportHistoryCsv}
          className="h-7 text-xs text-muted-foreground hover:text-primary"
          title="Exportar histórico filtrado em CSV"
        >
          <Download className="h-3 w-3 mr-1" /> CSV
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onLimparHistorico}
          className="h-7 text-xs text-muted-foreground hover:text-destructive"
          title="Limpar histórico"
        >
          <Trash2 className="h-3 w-3 mr-1" /> Limpar
        </Button>
      </div>
    </div>

    {/* Filtros */}
    <div className="grid grid-cols-1 md:grid-cols-4 gap-2 px-3 py-2 border-b border-border/40 bg-muted/20">
      <Input
        placeholder="Buscar por domínio ou LinkedIn…"
        value={historyQ}
        onChange={(e) => setHistoryQ(e.target.value)}
        className="h-8 text-xs md:col-span-2"
      />
      <select
        value={historyStatus}
        onChange={(e) => setHistoryStatus(e.target.value as typeof historyStatus)}
        className="h-8 rounded-md border border-input bg-background px-2 text-xs"
        aria-label="Filtrar por status"
      >
        <option value="all">Todos os status</option>
        <option value="done">Concluído</option>
        <option value="failed">Falhou</option>
        <option value="cancelled">Cancelado</option>
        <option value="processing">Processando</option>
        <option value="queued">Em fila</option>
      </select>
      <div className="flex items-center gap-1">
        <Input
          type="date"
          value={historyFrom}
          onChange={(e) => setHistoryFrom(e.target.value)}
          className="h-8 text-xs"
          aria-label="Data inicial"
        />
        <span className="text-xs text-muted-foreground">→</span>
        <Input
          type="date"
          value={historyTo}
          onChange={(e) => setHistoryTo(e.target.value)}
          className="h-8 text-xs"
          aria-label="Data final"
        />
      </div>
    </div>

    {filtrosAtivos && (
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b border-border/40 bg-muted/10 text-xs text-muted-foreground">
        <span>
          Mostrando <strong className="text-foreground">{filteredHistory.length}</strong> de {dmHistory.length}
          {" · "}filtros ativos
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-6 text-xs"
          onClick={limparFiltros}
        >
          <X className="h-3 w-3 mr-1" /> Limpar filtros
        </Button>
      </div>
    )}

    <ScrollArea className="max-h-64">
      {filteredHistory.length === 0 ? (
        <div className="px-3 py-6 text-center text-xs text-muted-foreground">
          Nenhum item corresponde aos filtros atuais.
        </div>
      ) : (

        <ul className="divide-y divide-border/40">
          {filteredHistory.map((h) => {
            const badge =
              h.status === "done"
                ? { cls: "bg-success/15 text-success-text border-success/30", label: "Concluído", Icon: CheckCircle2 }
                : h.status === "cancelled"
                ? { cls: "bg-muted text-muted-foreground border-border/50", label: "Cancelado", Icon: X }
                : h.status === "processing"
                ? { cls: "bg-primary/15 text-primary border-primary/30", label: "Processando", Icon: Loader2 }
                : h.status === "queued"
                ? { cls: "bg-warning/15 text-warning-text border-warning/30", label: "Em fila", Icon: Clock }
                : { cls: "bg-destructive/15 text-destructive border-destructive/30", label: "Falhou", Icon: XCircle };
            const queuedForRetry = autoRetryQueue.includes(h.domain);
            return (
              <li
                key={h.id}
                id={`dm-history-${h.id}`}
                className={`flex items-center justify-between gap-3 px-3 py-2 text-sm transition-colors ${
                  highlightedHistoryId === h.id ? "bg-primary/10 ring-1 ring-primary/40" : ""
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Globe className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="font-medium truncate">{h.domain}</span>
                    <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${badge.cls}`}>
                      <badge.Icon className="h-3 w-3 mr-1" />
                      {badge.label}
                    </Badge>
                    {h.status === "done" && (
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                        {h.total} decisor{h.total === 1 ? "" : "es"}
                      </Badge>
                    )}
                    {h.durationMs != null && h.durationMs > 0 && (h.status === "done" || h.status === "failed" || h.status === "cancelled") && (
                      <Badge
                        variant="outline"
                        className="text-[10px] px-1.5 py-0 border-border/60 text-muted-foreground"
                        title="duration_ms desta busca"
                      >
                        <Clock className="h-3 w-3 mr-1" /> {formatDuration(h.durationMs)}
                      </Badge>
                    )}
                    {queuedForRetry && (
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-primary/40 text-primary">
                        <Clock className="h-3 w-3 mr-1" /> Aguardando retry
                      </Badge>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5 truncate">
                    {formatDistanceToNow(new Date(h.finishedAt), { addSuffix: true, locale: ptBR })}
                    {avgDurationByDomain.get(h.domain) != null && (
                      <> · <span title="Tempo médio deste domínio">μ {formatDuration(avgDurationByDomain.get(h.domain) ?? null)}</span></>
                    )}
                    {h.linkedin && <> · <span className="truncate">{h.linkedin}</span></>}
                    {h.message && <> · <span className="text-destructive/80">{h.message}</span></>}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs"
                    title="Preencher campos com este domínio"
                    onClick={() => onRetomar(h)}
                  >
                    Retomar
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    title="Preencher e buscar novamente"
                    disabled={buscaEmAndamento || (rateLimitCountdown != null && rateLimitCountdown > 0)}
                    onClick={() => {
                      setDomain(h.domain);
                      setLinkedinCompanyUrl(h.linkedin ?? "");
                      setDomainError(null);
                      setLinkedinError(null);
                      setTimeout(() => onReprocessar(), 0);
                    }}
                  >
                    <RotateCw className="h-3 w-3 mr-1" /> Reprocessar
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-foreground"
                    title="Copiar deep-link deste resultado"
                    aria-label="Copiar o link direto deste resultado"
                    onClick={async () => {
                      const url = `${window.location.origin}/?view=lusha&tab=history&historyId=${encodeURIComponent(h.id)}`;
                      try {
                        await navigator.clipboard.writeText(url);
                        toast({ title: "Link copiado", description: "Cole em qualquer lugar para abrir este resultado." });
                      } catch {
                        toast({ title: "Falha ao copiar", description: "Copie manualmente: " + url, variant: "destructive" });
                      }
                    }}
                  >
                    <Link2 className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    title="Excluir esta entrada do histórico"
                    aria-label="Excluir esta entrada do histórico"
                    onClick={() => onExcluirEntrada(h.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>

                </div>
              </li>
            );
          })}
        </ul>
      )}
    </ScrollArea>
    </div>
  );
}
