import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { exigirLinhaGravada } from "@/lib/write-guard";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { Mail, RefreshCw, Trash2, Plus, AlertCircle, CheckCircle2, User as UserIcon, Building2, KeyRound, Link2, ArrowLeftRight, History, ShieldCheck } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePermissions } from "@/hooks/usePermissions";
import { DisconnectAccountDialog } from "./DisconnectAccountDialog";
import { EmailAccountsAuditPanel } from "./EmailAccountsAuditPanel";
import { EmailSyncHistorySheet } from "./EmailSyncHistorySheet";
import { DeliverabilityCheckDialog } from "./DeliverabilityCheckDialog";
import { describeEmailError, isAuthErrorMessage } from "@/lib/emailErrorMessages";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Account {
  id: string;
  provider: "gmail" | "outlook";
  email: string;
  display_name: string | null;
  active: boolean;
  last_polled_at: string | null;
  last_error: string | null;
  created_at: string;
  scope_type: "user" | "organization";
  user_id: string;
  reconnect_attempts: number;
  reconnect_next_at: string | null;
  reconnect_max_attempts: number;
  reconnect_required: boolean;
  reconnect_last_error: string | null;
}

/** Identifica erros que exigem reconexão OAuth (refresh token expirado/revogado). */
const isAuthError = (err: string | null) => isAuthErrorMessage(err);

export function EmailAccountsPanel() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [connecting, setConnecting] = useState<"gmail" | "outlook" | null>(null);
  const [scopeType, setScopeType] = useState<"user" | "organization">("user");
  const { isAdmin } = usePermissions();
  const notifiedErrorsRef = useRef<Map<string, string>>(new Map());
  const [disconnectTarget, setDisconnectTarget] = useState<Account | null>(null);
  const [scopeChangeTarget, setScopeChangeTarget] = useState<Account | null>(null);
  const [historyTarget, setHistoryTarget] = useState<Account | null>(null);
  const [deliverabilityTarget, setDeliverabilityTarget] = useState<Account | null>(null);

  const { data: accounts = [], isLoading } = useQuery({
    queryKey: ["email-accounts", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await db
        .from("email_accounts")
        .select("id,provider,email,display_name,active,last_polled_at,last_error,created_at,scope_type,user_id,reconnect_attempts,reconnect_next_at,reconnect_max_attempts,reconnect_required,reconnect_last_error")
        // Contas excluidas ficam na lixeira (deleted_at); o painel lista so as ativas.
        .is("deleted_at", null)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Account[];
    },
    refetchInterval: 30_000,
  });

  // Trata retorno do callback OAuth via query string
  useEffect(() => {
    const url = new URL(window.location.href);
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const provider = sessionStorage.getItem("oauth_provider") as "gmail" | "outlook" | null;
    const expectedState = sessionStorage.getItem("oauth_state");
    if (!code || !provider || !state || state !== expectedState) return;

    const redirectUri = `${window.location.origin}${window.location.pathname}`;
    sessionStorage.removeItem("oauth_provider");
    sessionStorage.removeItem("oauth_state");
    url.searchParams.delete("code");
    url.searchParams.delete("state");
    url.searchParams.delete("scope");
    window.history.replaceState({}, "", url.toString());

    (async () => {
      const { data, error } = await supabase.functions.invoke("email-oauth-callback", {
        body: { provider, code, redirect_uri: redirectUri, state },
      });
      if (error || data?.error) {
        toast({ title: "Falha ao conectar", description: data?.error ?? error?.message, variant: "destructive" });
      } else {
        const scope = data?.account?.scope_type === "organization" ? "compartilhada" : "pessoal";
        toast({ title: "Conta conectada", description: `${data?.account?.email} (${scope})` });
        qc.invalidateQueries({ queryKey: ["email-accounts"] });
      }
    })();
  }, [qc]);

  const connectMutation = useMutation({
    mutationFn: async (provider: "gmail" | "outlook") => {
      if (scopeType === "organization" && !isAdmin) {
        throw new Error("Apenas administradores podem conectar caixas compartilhadas (scope organization).");
      }
      setConnecting(provider);
      const redirectUri = `${window.location.origin}${window.location.pathname}`;
      const { data, error } = await supabase.functions.invoke("email-oauth-connect", {
        body: { provider, redirect_uri: redirectUri, scope_type: scopeType },
      });
      if (error || data?.error) throw new Error(data?.error ?? error?.message);
      sessionStorage.setItem("oauth_provider", provider);
      sessionStorage.setItem("oauth_state", data.state);
      window.location.href = data.url;
    },
    onError: (e: Error) => {
      setConnecting(null);
      toast({ title: "Permissão negada", description: e.message, variant: "destructive" });
    },
  });

  // Notifica via toast quando aparecer um novo erro em uma conta
  useEffect(() => {
    accounts.forEach((acc) => {
      const prev = notifiedErrorsRef.current.get(acc.id);
      if (acc.last_error && acc.last_error !== prev) {
        const info = describeEmailError(acc.last_error);
        if (info?.kind === "auth") {
          toast({
            title: info.title,
            description: `${acc.email} — ${info.description} ${info.actionHint}`,
            variant: "destructive",
            action: (
              <button
                onClick={() => connectMutation.mutate(acc.provider)}
                className="inline-flex items-center gap-1 rounded-md border border-destructive/40 px-2 py-1 text-xs font-medium text-destructive hover:bg-destructive/10"
              >
                <Link2 className="h-3 w-3" /> Reconectar
              </button>
            ),
          });
        } else {
          toast({
            title: info?.title ?? "Falha na sincronização",
            description: `${acc.email} — ${info?.description ?? acc.last_error.slice(0, 120)} ${info?.actionHint ?? ""}`.trim(),
            variant: "destructive",
          });
        }
        notifiedErrorsRef.current.set(acc.id, acc.last_error);
      } else if (!acc.last_error && prev) {
        notifiedErrorsRef.current.delete(acc.id);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accounts]);

  const pollMutation = useMutation({
    mutationFn: async (input: string | { id: string; force?: boolean }) => {
      const accountId = typeof input === "string" ? input : input.id;
      const force = typeof input === "string" ? false : !!input.force;
      const target = accounts.find((a) => a.id === accountId);
      if (target?.scope_type === "organization" && !isAdmin) {
        throw new Error("Apenas administradores podem sincronizar caixas compartilhadas da organização.");
      }
      const { data, error } = await supabase.functions.invoke("email-poll-replies", {
        body: { account_id: accountId, force_retry: force },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (d) => {
      toast({ title: "Polling concluído", description: `${JSON.stringify(d?.results?.[0] ?? {})}` });
      qc.invalidateQueries({ queryKey: ["email-accounts"] });
    },
    onError: (e: Error) => toast({ title: "Permissão negada", description: e.message, variant: "destructive" }),
  });

  /**
   * Converte uma conta entre escopos `user` ↔ `organization`.
   *
   * Restrições enforced pela RLS de `email_accounts` (USING + WITH CHECK):
   * - Personal → Shared: requer que o usuário seja admin da org E dono atual da conta.
   * - Shared → Personal: requer admin (USING) e reatribui `user_id` para `auth.uid()`
   *   (WITH CHECK exige `user_id = auth.uid()` quando `scope_type='user'`).
   */
  const scopeMutation = useMutation({
    mutationFn: async (acc: Account) => {
      if (!user?.id) throw new Error("Não autenticado.");
      const target: "user" | "organization" = acc.scope_type === "user" ? "organization" : "user";
      if (target === "organization" && !isAdmin) {
        throw new Error("Apenas administradores podem promover uma caixa para compartilhada.");
      }
      if (acc.scope_type === "organization" && !isAdmin) {
        throw new Error("Apenas administradores podem converter caixas compartilhadas.");
      }
      // Quando vira pessoal, o owner passa a ser o admin que está fazendo a conversão.
      const patch: { scope_type: "user" | "organization"; user_id?: string } =
        target === "user" ? { scope_type: "user", user_id: user.id } : { scope_type: "organization" };
      const { data, error } = await db
        .from("email_accounts")
        .update(patch)
        .eq("id", acc.id)
        .select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "Você não tem permissão para converter esta caixa.");
      return target;
    },
    onSuccess: (target, acc) => {
      const label = target === "organization" ? "compartilhada" : "pessoal";
      toast({ title: "Conta convertida", description: `${acc.email} agora é ${label}.` });
      qc.invalidateQueries({ queryKey: ["email-accounts"] });
      setScopeChangeTarget(null);
    },
    onError: (e: Error) => {
      toast({ title: "Falha ao converter", description: e.message, variant: "destructive" });
    },
  });

  return (
    <div className="space-y-4">
      {/* Banner agregando contas com erro */}
      {(() => {
        const failing = accounts.filter((a) => a.last_error);
        if (failing.length === 0) return null;
        const authFailing = failing.filter((a) => isAuthError(a.last_error));
        const syncFailing = failing.filter((a) => !isAuthError(a.last_error));
        // Agrupa por provedor para destacar qual integração está mais impactada.
        const byProvider: Record<"gmail" | "outlook", { all: Account[]; auth: Account[]; sync: Account[] }> = {
          gmail: {
            all: failing.filter((a) => a.provider === "gmail"),
            auth: authFailing.filter((a) => a.provider === "gmail"),
            sync: syncFailing.filter((a) => a.provider === "gmail"),
          },
          outlook: {
            all: failing.filter((a) => a.provider === "outlook"),
            auth: authFailing.filter((a) => a.provider === "outlook"),
            sync: syncFailing.filter((a) => a.provider === "outlook"),
          },
        };
        const providerLabel: Record<"gmail" | "outlook", string> = {
          gmail: "Gmail",
          outlook: "Outlook",
        };
        return (
          <div className="glass rounded-lg border border-destructive/30 bg-destructive/5 p-3">
            <div className="flex items-start gap-3">
              <div className="h-8 w-8 rounded-full bg-destructive/15 flex items-center justify-center shrink-0">
                <AlertCircle className="h-4 w-4 text-destructive" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-destructive">
                  {failing.length === 1
                    ? "1 caixa com problemas"
                    : `${failing.length} caixas com problemas`}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {authFailing.length > 0 && (
                    <span>
                      {authFailing.length} {authFailing.length === 1 ? "precisa" : "precisam"} de reconexão
                      {syncFailing.length > 0 && " · "}
                    </span>
                  )}
                  {syncFailing.length > 0 && (
                    <span>
                      {syncFailing.length} {syncFailing.length === 1 ? "com erro" : "com erros"} de sincronização
                    </span>
                  )}
                </p>
                {/* Resumo por provedor: identifica rapidamente qual integração está afetada. */}
                <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  {(["gmail", "outlook"] as const)
                    .filter((p) => byProvider[p].all.length > 0)
                    .map((p) => {
                      const g = byProvider[p];
                      return (
                        <div
                          key={p}
                          className="flex items-center gap-2 rounded-md border border-destructive/20 bg-background/40 px-2 py-1.5"
                        >
                          <Mail className="h-3.5 w-3.5 text-destructive shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-medium text-foreground">
                              {providerLabel[p]} · {g.all.length} {g.all.length === 1 ? "conta" : "contas"}
                            </p>
                            <p className="text-[10px] text-muted-foreground truncate">
                              {g.auth.length > 0 && (
                                <span className="text-destructive">{g.auth.length} reconexão</span>
                              )}
                              {g.auth.length > 0 && g.sync.length > 0 && " · "}
                              {g.sync.length > 0 && (
                                <span>{g.sync.length} sync</span>
                              )}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {authFailing.slice(0, 3).map((a) => (
                    <Button
                      key={a.id}
                      size="sm"
                      variant="outline"
                      className="h-7 gap-1 text-xs border-destructive/40 text-destructive hover:bg-destructive/10"
                      disabled={!!connecting}
                      onClick={() => connectMutation.mutate(a.provider)}
                    >
                      <Link2 className="h-3 w-3" /> Reconectar {a.email}
                    </Button>
                  ))}
                  {authFailing.length > 3 && (
                    <span className="text-[11px] text-muted-foreground self-center">
                      +{authFailing.length - 3} outras
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      <div className="flex flex-wrap items-center gap-2">
        <Select value={scopeType} onValueChange={(v) => setScopeType(v as "user" | "organization")}>
          <SelectTrigger className="h-8 w-[200px] text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="user">
              <div className="flex items-center gap-2"><UserIcon className="h-3 w-3" /> Caixa pessoal (SDR)</div>
            </SelectItem>
            <SelectItem value="organization" disabled={!isAdmin}>
              <div className="flex items-center gap-2"><Building2 className="h-3 w-3" /> Caixa compartilhada (org){!isAdmin && " · admin"}</div>
            </SelectItem>
          </SelectContent>
        </Select>
        <Button size="sm" disabled={!!connecting} onClick={() => connectMutation.mutate("gmail")} className="gap-2">
          <Plus className="h-3.5 w-3.5" /> Conectar Gmail
        </Button>
        <Button size="sm" variant="outline" disabled={!!connecting} onClick={() => connectMutation.mutate("outlook")} className="gap-2">
          <Plus className="h-3.5 w-3.5" /> Conectar Outlook
        </Button>
        <p className="text-[11px] text-muted-foreground ml-auto">
          {scopeType === "organization"
            ? "Caixa visível a toda a organização — apenas admins gerenciam."
            : "Caixa visível apenas para você."}
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : accounts.length === 0 ? (
        <div className="glass rounded-lg p-6 text-center">
          <Mail className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-foreground">Nenhuma caixa conectada</p>
          <p className="text-xs text-muted-foreground mt-1">Conecte uma caixa para detectar replies das suas campanhas.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {accounts.map((acc) => {
            const isOrgScoped = acc.scope_type === "organization";
            const canManage = !isOrgScoped || isAdmin;
            const lockReason = "Apenas administradores gerenciam caixas compartilhadas.";
            const blockedToast = () =>
              toast({ title: "Permissão negada", description: lockReason, variant: "destructive" });
            return (
            <div key={acc.id} className="glass rounded-lg p-3 flex items-center gap-3">
              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <Mail className="h-4 w-4 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium truncate">{acc.email}</p>
                  <Badge variant="outline" className="text-[10px] capitalize">{acc.provider}</Badge>
                  {acc.scope_type === "organization" ? (
                    <Badge variant="outline" className="text-[10px] gap-1 border-primary/30 text-primary">
                      <Building2 className="h-2.5 w-2.5" /> Compartilhada
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[10px] gap-1">
                      <UserIcon className="h-2.5 w-2.5" /> Pessoal
                    </Badge>
                  )}
                  {acc.last_error ? (
                    (() => {
                      const info = describeEmailError(acc.last_error)!;
                      const Icon = info.kind === "auth" ? KeyRound : AlertCircle;
                      const tone =
                        info.severity === "warning"
                          ? "text-warning border-warning/40"
                          : "text-destructive border-destructive/40";
                      return (
                        <Badge
                          variant="outline"
                          className={`text-[10px] gap-1 ${tone}`}
                          title={`${info.description} ${info.actionHint}`}
                        >
                          <Icon className="h-2.5 w-2.5" />
                          {info.title}
                          {info.code && <span className="opacity-60">· {info.code}</span>}
                        </Badge>
                      );
                    })()
                  ) : (
                    <Badge variant="outline" className="text-[10px] gap-1 text-success border-success/30"><CheckCircle2 className="h-2.5 w-2.5" />Ativa</Badge>
                  )}
                  {acc.reconnect_required && (
                    <Badge variant="outline" className="text-[10px] gap-1 text-destructive border-destructive/40">
                      <Link2 className="h-2.5 w-2.5" /> Reconexão manual
                    </Badge>
                  )}
                  {!acc.reconnect_required && acc.reconnect_attempts > 0 && acc.reconnect_next_at && (
                    <Badge variant="outline" className="text-[10px] gap-1 text-warning border-warning/40">
                      <RefreshCw className="h-2.5 w-2.5" />
                      Auto-retry {acc.reconnect_attempts}/{acc.reconnect_max_attempts}
                    </Badge>
                  )}
                </div>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  {acc.last_polled_at ? `Última sync: ${new Date(acc.last_polled_at).toLocaleString("pt-BR")}` : "Aguardando primeira sync"}
                  {acc.last_error && (() => {
                    const info = describeEmailError(acc.last_error)!;
                    return (
                      <span className="text-destructive ml-2" title={info.raw}>
                        · {info.actionHint}
                      </span>
                    );
                  })()}
                  {!canManage && <span className="ml-2 text-warning">· somente leitura</span>}
                </p>
                {!acc.reconnect_required && acc.reconnect_next_at && new Date(acc.reconnect_next_at) > new Date() && (
                  <p className="text-[10px] text-warning mt-0.5">
                    Próxima tentativa automática: {new Date(acc.reconnect_next_at).toLocaleString("pt-BR")}
                  </p>
                )}
              </div>
              {acc.last_error && isAuthError(acc.last_error) && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 gap-1 text-xs border-destructive/40 text-destructive hover:bg-destructive/10"
                  disabled={!!connecting || !canManage}
                  title={!canManage ? lockReason : undefined}
                  onClick={() => (canManage ? connectMutation.mutate(acc.provider) : blockedToast())}
                >
                  <Link2 className="h-3 w-3" /> Reconectar
                </Button>
              )}
              {(() => {
                const wantsOrg = acc.scope_type === "user";
                const canConvert = isAdmin && (wantsOrg ? acc.user_id === user?.id : true);
                const reason = !isAdmin
                  ? "Apenas administradores podem alterar o escopo."
                  : wantsOrg && acc.user_id !== user?.id
                  ? "Só o dono atual da caixa pessoal pode promovê-la a compartilhada."
                  : undefined;
                return (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 gap-1 text-xs"
                    disabled={!canConvert || scopeMutation.isPending}
                    title={reason ?? (wantsOrg ? "Tornar compartilhada (org)" : "Tornar pessoal")}
                    onClick={() => (canConvert ? setScopeChangeTarget(acc) : toast({ title: "Permissão negada", description: reason ?? "", variant: "destructive" }))}
                  >
                    <ArrowLeftRight className="h-3 w-3" />
                    {wantsOrg ? "→ Org" : "→ Pessoal"}
                  </Button>
                );
              })()}
              {(() => {
                const hasBackoff = !!acc.reconnect_next_at && new Date(acc.reconnect_next_at) > new Date();
                const label = hasBackoff && !acc.reconnect_required ? "Tentar agora" : "Sincronizar";
                const titleExtra = hasBackoff && !acc.reconnect_required
                  ? "Ignora o backoff e força uma nova tentativa imediata."
                  : undefined;
                return (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 gap-1 text-xs"
                    onClick={() =>
                      canManage
                        ? pollMutation.mutate({ id: acc.id, force: hasBackoff })
                        : blockedToast()
                    }
                    disabled={pollMutation.isPending || !canManage || acc.reconnect_required}
                    title={!canManage ? lockReason : titleExtra}
                  >
                    <RefreshCw className={`h-3 w-3 ${pollMutation.isPending ? "animate-spin" : ""}`} />
                    {label}
                  </Button>
                );
              })()}
              <Button
                size="sm"
                variant="ghost"
                className="h-8 gap-1 text-xs"
                onClick={() => setHistoryTarget(acc)}
                title="Ver histórico de sincronizações"
              >
                <History className="h-3 w-3" /> Histórico
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 gap-1 text-xs"
                onClick={() => setDeliverabilityTarget(acc)}
                title="Verificar SPF, DKIM, DMARC e MX do domínio"
              >
                <ShieldCheck className="h-3 w-3" /> Entregabilidade
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 text-destructive hover:text-destructive"
                onClick={() => (canManage ? setDisconnectTarget(acc) : blockedToast())}
                disabled={!canManage}
                title={!canManage ? lockReason : "Desconectar e revogar tokens"}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
            );
          })}
        </div>
      )}

      <DisconnectAccountDialog
        account={disconnectTarget}
        open={!!disconnectTarget}
        onOpenChange={(o) => !o && setDisconnectTarget(null)}
      />

      <EmailSyncHistorySheet
        account={historyTarget ? { id: historyTarget.id, email: historyTarget.email, provider: historyTarget.provider } : null}
        open={!!historyTarget}
        onOpenChange={(o) => !o && setHistoryTarget(null)}
      />

      <DeliverabilityCheckDialog
        email={deliverabilityTarget?.email ?? null}
        open={!!deliverabilityTarget}
        onOpenChange={(o) => !o && setDeliverabilityTarget(null)}
      />

      {isAdmin && <EmailAccountsAuditPanel />}

      <AlertDialog open={!!scopeChangeTarget} onOpenChange={(o) => !o && setScopeChangeTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {scopeChangeTarget?.scope_type === "user"
                ? "Tornar caixa compartilhada?"
                : "Tornar caixa pessoal?"}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm">
                <p>
                  <span className="font-medium text-foreground">{scopeChangeTarget?.email}</span> passará de{" "}
                  <Badge variant="outline" className="text-[10px] mx-1">
                    {scopeChangeTarget?.scope_type === "user" ? "Pessoal" : "Compartilhada"}
                  </Badge>
                  para{" "}
                  <Badge variant="outline" className="text-[10px] mx-1 border-primary/30 text-primary">
                    {scopeChangeTarget?.scope_type === "user" ? "Compartilhada" : "Pessoal"}
                  </Badge>
                  .
                </p>
                {scopeChangeTarget?.scope_type === "user" ? (
                  <p className="text-muted-foreground">
                    Todos os membros da organização poderão visualizá-la. Apenas administradores poderão sincronizar,
                    reconectar ou desconectar.
                  </p>
                ) : (
                  <p className="text-muted-foreground">
                    A caixa deixará de ser visível para os demais membros e o dono passará a ser você. Tokens OAuth e
                    histórico de sincronização são preservados.
                  </p>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={scopeMutation.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={scopeMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (scopeChangeTarget) scopeMutation.mutate(scopeChangeTarget);
              }}
            >
              {scopeMutation.isPending ? "Convertendo..." : "Confirmar conversão"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}