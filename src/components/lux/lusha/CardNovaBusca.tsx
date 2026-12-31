import type { Dispatch, ReactNode, SetStateAction } from "react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { AlertTriangle, CheckCircle2, Clock, Copy, ExternalLink, Globe, Keyboard, Link2, Loader2, Search, Sparkles, X, XCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import { DecisionMakersGrid } from "@/components/lux/lusha/DecisionMakersGrid";
import type { DetailsModalState } from "@/components/lux/lusha/DetailsModal";
import { formatDurationMs, type DMHistoryEntry } from "@/components/lux/lusha/historyUtils";
import type {
  DecisionMaker, DMCompanyResult, RevealedEntry,
} from "@/components/lux/lusha/types";

export type SearchPhase = "idle" | "queued" | "processing" | "done" | "failed" | "cancelled";

/** O que o card precisa da mutation de busca por domínio. */
type DMBuscaMutation = {
  isPending: boolean;
  mutate: () => void;
};

type Props = {
  domain: string;
  setDomain: Dispatch<SetStateAction<string>>;
  domainError: string | null;
  setDomainError: Dispatch<SetStateAction<string | null>>;
  linkedinCompanyUrl: string;
  setLinkedinCompanyUrl: Dispatch<SetStateAction<string>>;
  linkedinError: string | null;
  setLinkedinError: Dispatch<SetStateAction<string | null>>;
  copiedLinkedin: boolean;
  setCopiedLinkedin: Dispatch<SetStateAction<boolean>>;
  setRevealedData: Dispatch<SetStateAction<Record<string, RevealedEntry>>>;
  validateDomain: (raw: string) => { value: string; error: string | null };
  validateLinkedinCompanyUrl: (raw: string) => { value: string; error: string | null };
  applyExample: () => void;
  canSearchDomain: boolean;
  dmMutation: DMBuscaMutation;
  searchPhase: SearchPhase;
  searchProgress: number;
  searchStatusMsg: string;
  searchElapsedMs: number;
  cancelSearch: () => void;
  rateLimitCountdown: number | null;
  dmResults: DMCompanyResult[] | null;
  revealingIds: Set<string>;
  revealedData: Record<string, RevealedEntry>;
  handleReveal: (dm: DecisionMaker) => void;
  seniorityBadge: (s: string) => string;
  recentDuplicate: DMHistoryEntry | null;
  avgDurationByDomain: Map<string, number>;
  setHighlightedHistoryId: Dispatch<SetStateAction<string | null>>;
  setResultsTab: Dispatch<SetStateAction<"oracle" | "results" | "history" | "credits">>;
  setDetailsModal: Dispatch<SetStateAction<DetailsModalState | null>>;
  /** Card do histórico, montado pela tela, que é dona da fila e das preferências. */
  historico: ReactNode;
};

/** Busca por domínio (decisores) com progresso, resultado e histórico. */
export const CardNovaBusca = ({
  domain,
  setDomain,
  domainError,
  setDomainError,
  linkedinCompanyUrl,
  setLinkedinCompanyUrl,
  linkedinError,
  setLinkedinError,
  copiedLinkedin,
  setCopiedLinkedin,
  setRevealedData,
  validateDomain,
  validateLinkedinCompanyUrl,
  applyExample,
  canSearchDomain,
  dmMutation,
  searchPhase,
  searchProgress,
  searchStatusMsg,
  searchElapsedMs,
  cancelSearch,
  rateLimitCountdown,
  dmResults,
  revealingIds,
  revealedData,
  handleReveal,
  seniorityBadge,
  recentDuplicate,
  avgDurationByDomain,
  setHighlightedHistoryId,
  setResultsTab,
  setDetailsModal,
  historico,
}: Props) => {
  return (
  <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
    <CardHeader>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-primary" />
            Descubra com quem se conectar
          </CardTitle>
          <CardDescription>
            Consulte o Oráculo — crie conexão com os principais decisores!
          </CardDescription>
        </div>
      </div>
    </CardHeader>
    <CardContent className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
        <div className="space-y-2 rounded-lg border border-border/50 bg-card/30 p-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <Label htmlFor="lusha-domain">Domínio da empresa <span className="text-destructive" aria-label="obrigatório">*</span></Label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-xs text-primary hover:text-primary"
              onClick={applyExample}
              disabled={dmMutation.isPending}
            >
              <Sparkles className="h-3 w-3 mr-1" /> Preencher exemplo
            </Button>
          </div>
          <div className="relative">
            <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="lusha-domain"
              value={domain}
              onChange={(e) => {
                setDomain(e.target.value);
                if (domainError) setDomainError(null);
              }}
              onBlur={() => {
                const { value, error } = validateDomain(domain);
                if (value !== domain) setDomain(value);
                setDomainError(error);
              }}
              onPaste={(e) => {
                const pasted = e.clipboardData.getData("text");
                if (pasted && /https?:\/\//i.test(pasted)) {
                  e.preventDefault();
                  const { value, error } = validateDomain(pasted);
                  setDomain(value);
                  setDomainError(error);
                }
              }}
              placeholder="Ex: natura.com.br"
              className={`pl-9 ${domainError ? "border-destructive focus-visible:ring-destructive" : ""}`}
              disabled={dmMutation.isPending}
              aria-invalid={!!domainError}
              aria-describedby="lusha-domain-help"
              onKeyDown={(e) => {
                if (e.key === "Enter" && canSearchDomain) dmMutation.mutate();
              }}
            />
          </div>
          {domainError ? (
            <p className="text-xs text-destructive flex items-start gap-1">
              <AlertTriangle className="h-3 w-3 mt-0.5 shrink-0" />
              <span>{domainError}</span>
            </p>
          ) : (
            <div id="lusha-domain-help" className="text-xs text-muted-foreground space-y-1">
              <p>Informe o <strong>domínio do site oficial</strong> da empresa (sem <code className="text-[10px] px-1 rounded bg-muted">https://</code> e sem <code className="text-[10px] px-1 rounded bg-muted">www</code>).</p>
              <p>
                ✅ Aceitos: <code className="text-[10px] px-1 rounded bg-muted">natura.com.br</code>, <code className="text-[10px] px-1 rounded bg-muted">magazineluiza.com.br</code>
              </p>
              <p>
                ❌ Não use: <code className="text-[10px] px-1 rounded bg-muted">linkedin.com/company/natura</code>
              </p>
            </div>
          )}
        </div>

        <div className="space-y-2 rounded-lg border border-border/50 bg-card/30 p-3">
          <Label htmlFor="lusha-linkedin">
            Página da empresa no LinkedIn <span className="text-muted-foreground font-normal">(opcional)</span>
          </Label>

          <div className="relative flex gap-2">
            <div className="relative flex-1">
              <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="lusha-linkedin"
                value={linkedinCompanyUrl}
                onChange={(e) => {
                  setLinkedinCompanyUrl(e.target.value);
                  if (linkedinError) setLinkedinError(null);
                }}
                onBlur={() => {
                  const { value, error } = validateLinkedinCompanyUrl(linkedinCompanyUrl);
                  if (value !== linkedinCompanyUrl) setLinkedinCompanyUrl(value);
                  setLinkedinError(error);
                }}
                onPaste={(e) => {
                  const pasted = e.clipboardData.getData("text");
                  if (pasted && (/https?:\/\//i.test(pasted) || /\?/.test(pasted))) {
                    e.preventDefault();
                    const { value, error } = validateLinkedinCompanyUrl(pasted);
                    setLinkedinCompanyUrl(value);
                    setLinkedinError(error);
                  }
                }}
                placeholder="Ex: linkedin.com/company/natura"
                className={`pl-9 ${linkedinError ? "border-destructive focus-visible:ring-destructive" : ""}`}
                disabled={dmMutation.isPending}
                aria-invalid={!!linkedinError}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && canSearchDomain) dmMutation.mutate();
                }}
              />
            </div>
            {(() => {
              const { value, error } = validateLinkedinCompanyUrl(linkedinCompanyUrl);
              const isValid = !!value && !error;
              const fullUrl = isValid ? `https://${value}` : "";
              return (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={!isValid}
                    onClick={async () => {
                      if (!isValid) return;
                      try {
                        await navigator.clipboard.writeText(fullUrl);
                        setCopiedLinkedin(true);
                        toast({ title: "Link copiado", description: fullUrl });
                        setTimeout(() => setCopiedLinkedin(false), 1500);
                      } catch {
                        toast({ title: "Falha ao copiar", description: "Copie manualmente.", variant: "destructive" });
                      }
                    }}
                    title={isValid ? "Copiar link do LinkedIn" : "Informe uma URL válida do LinkedIn"}
                    aria-label={copiedLinkedin ? "Link do LinkedIn copiado" : "Copiar link do LinkedIn"}
                    className="shrink-0"
                  >
                    {copiedLinkedin ? <CheckCircle2 className="h-4 w-4 text-success-text" /> : <Copy className="h-4 w-4" />}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="default"
                    disabled={!isValid}
                    onClick={() => {
                      if (isValid) window.open(fullUrl, "_blank", "noopener,noreferrer");
                    }}
                    title={isValid ? "Abrir página no LinkedIn" : "Informe uma URL válida do LinkedIn"}
                    className="shrink-0"
                  >
                    <ExternalLink className="h-4 w-4 mr-1" />
                    Abrir LinkedIn
                  </Button>
                </>
              );
            })()}
          </div>
          {linkedinError ? (
            <p className="text-xs text-destructive flex items-start gap-1">
              <AlertTriangle className="h-3 w-3 mt-0.5 shrink-0" />
              <span>{linkedinError}</span>
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Opcional. Guardado junto do contato para referência — a busca é feita pelo domínio.
            </p>
          )}
        </div>

        {/* Aviso de duplicidade recente (últimas 24h) */}
        {recentDuplicate && !dmMutation.isPending && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning/5 px-3 py-2 text-xs text-warning-text"
          >
            <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-warning-text" />
            <div className="flex-1">
              <span className="font-medium">Domínio já consultado</span>{" "}
              {formatDistanceToNow(new Date(recentDuplicate.finishedAt), { addSuffix: true, locale: ptBR })}
              {recentDuplicate.status === "done" && recentDuplicate.total > 0 && (
                <> — {recentDuplicate.total} decisor{recentDuplicate.total === 1 ? "" : "es"} retornado(s)</>
              )}
              . Você pode <button
                type="button"
                className="underline hover:text-warning-text"
                onClick={() => {
                  setResultsTab("history");
                  setHighlightedHistoryId(recentDuplicate.id);
                }}
              >abrir o resultado anterior</button> para evitar consulta redundante.
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="text-[11px] text-muted-foreground inline-flex items-center gap-1">
            <Keyboard className="h-3 w-3" />
            Dica: <kbd className="px-1 py-0.5 rounded border border-border/50 bg-muted/50 font-mono">Ctrl</kbd>
            <span>+</span>
            <kbd className="px-1 py-0.5 rounded border border-border/50 bg-muted/50 font-mono">Enter</kbd>
            para buscar
          </div>
          <div className="flex justify-end gap-2">
            {dmMutation.isPending && (
              <Button
                type="button"
                variant="outline"
                onClick={cancelSearch}
                className="min-w-[130px]"
                aria-label="Cancelar busca em andamento"
              >
                <X className="mr-2 h-4 w-4" />
                Cancelar
              </Button>
            )}
            <Button
              onClick={() => dmMutation.mutate()}
              disabled={!canSearchDomain}
              className="min-w-[180px]"
              title={
                !domain.trim()
                  ? "Informe o domínio do site oficial da empresa (ex.: natura.com.br). A busca é feita por domínio."
                  : rateLimitCountdown != null && rateLimitCountdown > 0
                  ? `Aguarde ${rateLimitCountdown}s antes da próxima busca`
                  : undefined
              }
            >
              {dmMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Buscando...
                </>
              ) : rateLimitCountdown != null && rateLimitCountdown > 0 ? (
                <>
                  <Clock className="mr-2 h-4 w-4" />
                  Aguarde {rateLimitCountdown}s
                </>
              ) : (
                <>
                  <Search className="mr-2 h-4 w-4" />
                  Buscar Decisores
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* ── Indicador de progresso e status da busca ── */}
      {searchPhase !== "idle" && (
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className={`rounded-lg border p-3 space-y-2 ${
            searchPhase === "failed"
              ? "border-destructive/40 bg-destructive/5"
              : searchPhase === "cancelled"
              ? "border-muted-foreground/30 bg-muted/40"
              : searchPhase === "done"
              ? "border-success/30 bg-success/5"
              : "border-primary/30 bg-primary/5"
          }`}
        >
          <div className="flex items-center justify-between gap-3 text-sm">
            <div className="flex items-center gap-2 font-medium">
              {searchPhase === "queued" && (<><Clock className="h-4 w-4 text-primary" /> Em fila</>)}
              {searchPhase === "processing" && (<><Loader2 className="h-4 w-4 animate-spin text-primary" /> Processando</>)}
              {searchPhase === "done" && (<><CheckCircle2 className="h-4 w-4 text-success-text" /> Concluído</>)}
              {searchPhase === "failed" && (<><XCircle className="h-4 w-4 text-destructive" /> Falhou</>)}
              {searchPhase === "cancelled" && (<><X className="h-4 w-4 text-muted-foreground" /> Cancelada</>)}
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground tabular-nums">
              {(dmMutation.isPending || searchPhase === "done" || searchPhase === "failed" || searchPhase === "cancelled") && (
                <span aria-label="Tempo decorrido" title="Duração desta busca (duration_ms)">
                  ⏱ {formatDurationMs(searchElapsedMs)}
                </span>
              )}
              {avgDurationByDomain.get(domain) != null && (
                <span
                  aria-label="Média histórica deste domínio"
                  title="Tempo médio das buscas anteriores concluídas para este domínio"
                  className="hidden sm:inline"
                >
                  μ {formatDurationMs(avgDurationByDomain.get(domain) ?? null)}
                </span>
              )}
              <span>{Math.round(searchProgress)}%</span>
            </div>
          </div>
          <Progress
            value={searchProgress}
            className={
              searchPhase === "failed"
                ? "[&>div]:bg-destructive"
                : searchPhase === "cancelled"
                ? "[&>div]:bg-muted-foreground"
                : searchPhase === "done"
                ? "[&>div]:bg-success"
                : ""
            }
          />
          {searchStatusMsg && (
            <p className={`text-xs ${searchPhase === "failed" ? "text-destructive" : "text-muted-foreground"}`}>
              {searchStatusMsg}
            </p>
          )}
          {dmMutation.isPending && (
            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={cancelSearch}
                className="h-7 text-xs text-muted-foreground hover:text-destructive"
              >
                <X className="h-3 w-3 mr-1" /> Cancelar consulta
              </Button>
            </div>
          )}
          {rateLimitCountdown != null && rateLimitCountdown > 0 && (
            <div className="flex items-center gap-2 text-xs text-warning-text">
              <Clock className="h-3 w-3" />
              <span>Aguarde <strong className="tabular-nums">{rateLimitCountdown}s</strong> antes de tentar novamente (limite do Oráculo).</span>
            </div>
          )}
        </div>
      )}

      {historico}

      {dmMutation.isPending && (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      )}

      {!dmMutation.isPending && dmResults && (
        <DecisionMakersGrid
          results={dmResults}
          revealedData={revealedData}
          revealingIds={revealingIds}
          onReveal={handleReveal}
          onClearReveal={(id: string) =>
            setRevealedData((prev: Record<string, RevealedEntry>) => {
              const next = { ...prev };
              delete next[id];
              return next;
            })
          }
          onOpenDetails={setDetailsModal}
          seniorityBadgeClass={seniorityBadge}
        />
      )}
    </CardContent>
  </Card>
  );
};
