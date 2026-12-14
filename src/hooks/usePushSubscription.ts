import { useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { toast } from "@/hooks/use-toast";
import {
  assinarPush,
  cancelarPush,
  chavePublica,
  lerEstadoPush,
  pushSuportado,
  type EstadoPush,
} from "@/lib/push-notifications";

export interface PushSubscriptionRow {
  id: string;
  endpoint: string;
  user_agent: string | null;
  created_at: string;
  last_seen_at: string;
}

function asError(e: unknown): Error {
  if (e instanceof Error) return e;
  return new Error(typeof e === "string" ? e : "Erro desconhecido");
}

function endpointCurto(endpoint: string): string {
  try {
    const url = new URL(endpoint);
    return url.host;
  } catch {
    return endpoint.slice(0, 40);
  }
}

export function usePushSubscription() {
  const { activeOrgId } = useActiveOrganization();
  const orgId = activeOrgId;
  const qc = useQueryClient();

  const aparelhoQuery = useQuery({
    queryKey: ["push-estado", orgId],
    enabled: !!orgId,
    queryFn: () => lerEstadoPush(),
  });

  const inscricoesQuery = useQuery({
    queryKey: ["push-subscriptions", orgId],
    enabled: !!orgId,
    queryFn: async (): Promise<PushSubscriptionRow[]> => {
      const { data, error } = await supabase
        .from("push_subscriptions")
        .select("id, endpoint, user_agent, created_at, last_seen_at")
        .eq("organization_id", orgId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as PushSubscriptionRow[];
    },
  });

  const invalidar = useCallback(() => {
    void qc.invalidateQueries({ queryKey: ["push-estado", orgId] });
    void qc.invalidateQueries({ queryKey: ["push-subscriptions", orgId] });
  }, [qc, orgId]);

  const ativar = useMutation({
    mutationFn: async (): Promise<EstadoPush> => {
      if (!orgId) throw new Error("Selecione uma organização.");
      const resultado = await assinarPush();
      if (typeof resultado === "string") return resultado;

      const { data: sessao, error: erroSessao } = await supabase.auth.getUser();
      if (erroSessao) throw erroSessao;
      if (!sessao?.user)
        throw new Error("Sessão expirada: entre novamente para ativar.");

      const { error } = await db.from("push_subscriptions").upsert(
        {
          organization_id: orgId,
          user_id: sessao.user.id,
          endpoint: resultado.endpoint,
          p256dh: resultado.p256dh,
          auth: resultado.auth,
          user_agent: navigator.userAgent.slice(0, 200),
          last_seen_at: new Date().toISOString(),
        },
        { onConflict: "endpoint" },
      );
      if (error) throw error;
      return "ligado";
    },
    onSuccess: (estado) => {
      invalidar();
      if (estado === "ligado")
        toast({ title: "Notificações ativadas neste aparelho" });
      else if (estado === "negado")
        toast({
          title: "Permissão negada",
          description:
            "Libere as notificações deste site nas configurações do navegador.",
          variant: "destructive",
        });
      else if (estado === "indisponivel")
        toast({
          title: "Push indisponível",
          description:
            "Este navegador não suporta ou falta configurar a chave VAPID.",
          variant: "destructive",
        });
    },
    onError: (e: unknown) => {
      toast({
        title: "Não foi possível ativar as notificações",
        description: asError(e).message,
        variant: "destructive",
      });
    },
  });

  const desativar = useMutation({
    mutationFn: async () => {
      const endpoint = await cancelarPush();
      if (!endpoint) return;
      const { error } = await db
        .from("push_subscriptions")
        .delete()
        .eq("endpoint", endpoint);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidar();
      toast({ title: "Notificações desativadas neste aparelho" });
    },
    onError: (e: unknown) => {
      toast({
        title: "Não foi possível desativar",
        description: asError(e).message,
        variant: "destructive",
      });
    },
  });

  const enviarTeste = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new Error("Selecione uma organização.");
      const { data, error } = await supabase.functions.invoke("push-send", {
        body: {
          organization_id: orgId,
          title: "Teste do LUX IA",
          body: "Se você está vendo isto, as notificações push estão funcionando.",
          url: "/dashboard",
          tag: "lux-teste",
        },
      });
      if (error) throw error;
      const resultado = data as {
        assinaturas?: number;
        entregues?: number;
        detalhe?: string;
      } | null;
      if ((resultado?.entregues ?? 0) === 0) {
        throw new Error(
          resultado?.detalhe ??
            "Nenhum aparelho inscrito recebeu: ative as notificações neste aparelho primeiro.",
        );
      }
      return resultado;
    },
    onSuccess: () => {
      toast({ title: "Notificação de teste enviada" });
    },
    onError: (e: unknown) => {
      toast({
        title: "Falha ao enviar o teste",
        description: asError(e).message,
        variant: "destructive",
      });
    },
  });
  const removerAparelho = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db
        .from("push_subscriptions")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidar();
      toast({ title: "Aparelho removido" });
    },
    onError: (e: unknown) => {
      toast({
        title: "Não foi possível remover o aparelho",
        description: asError(e).message,
        variant: "destructive",
      });
    },
  });

  return {
    orgId,
    suportado: pushSuportado() && !!chavePublica(),
    estado: aparelhoQuery.data ?? ("indisponivel" as EstadoPush),
    carregandoEstado: aparelhoQuery.isLoading,
    inscricoes: inscricoesQuery.data ?? [],
    carregandoInscricoes: inscricoesQuery.isLoading,
    erroInscricoes: inscricoesQuery.error
      ? asError(inscricoesQuery.error)
      : null,
    ativar,
    desativar,
    removerAparelho,
    enviarTeste,
    endpointCurto,
  };
}
