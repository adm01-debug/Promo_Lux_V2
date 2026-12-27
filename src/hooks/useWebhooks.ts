import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { useAuth } from "@/contexts/auth-context";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { toast } from "@/lib/aviso";
import { exigirLinhaGravada } from "@/lib/write-guard";
import { traduzirErroTecnico } from "@/lib/mensagensDeErro";

export interface Webhook {
  id: string;
  name: string;
  url: string;
  secret: string;
  events: string[];
  active: boolean;
  total_sent: number;
  total_failed: number;
  last_triggered_at: string | null;
  created_at: string;
}

export interface WebhookDelivery {
  id: string;
  webhook_id: string;
  event: string;
  payload: unknown;
  status: "pending" | "sending" | "success" | "failed" | "retrying";
  status_code: number | null;
  response_body: string | null;
  error_message: string | null;
  attempts: number;
  delivered_at: string | null;
  created_at: string;
}

export const WEBHOOK_EVENTS = [
  "companies.insert", "companies.update", "companies.delete",
  "deals.insert", "deals.update", "deals.delete",
  "stakeholders.insert", "stakeholders.update", "stakeholders.delete",
  "security.org_violation_threshold",
  "scrape_jobs.completed", "scrape_jobs.failed",
  "workflows.completed", "workflows.failed",
] as const;

/**
 * Reduz a mensagem de falha a um resumo curto: o `response_body` do destino
 * pode conter dado sensível e o motivo exibido não precisa do texto completo.
 */
export function resumirMotivo(motivo: string, limite = 120): string {
  const texto = motivo.replace(/\s+/g, " ").trim();
  if (texto.length <= limite) return texto;
  return `${texto.slice(0, limite - 1).trimEnd()}…`;
}

/** Situação de saúde de um webhook, derivada das últimas entregas. */
export type WebhookHealth = "ativo" | "com-falhas" | "desativado-por-erro";

export interface WebhookHealthInfo {
  health: WebhookHealth;
  /** Motivo da última falha, já legível. Null quando nunca falhou. */
  motivo: string | null;
}

/**
 * L? a ?ltima entrega de cada webhook e resume o estado para a interface.
 *
 * A etapa 173 fez os erros definitivos (4xx do destino) caírem direto na fila
 * morta; sem isso aqui, o cliente não teria como saber que o webhook parou de
 * entregar e por qu?.
 */
export function useWebhookHealth(webhooks: Webhook[]) {
  const { user } = useAuth();
  const ids = webhooks.map((w) => w.id);
  const chave = [...ids].sort().join(",");

  const query = useQuery({
    queryKey: ["webhook_health", chave],
    enabled: !!user && ids.length > 0,
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("webhook_deliveries")
        .select("webhook_id, status, error_message, created_at")
        .in("webhook_id", ids)
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;

      const ultima = new Map<string, { status: string; error_message: string | null }>();
      for (const d of data ?? []) {
        if (!ultima.has(d.webhook_id)) {
          ultima.set(d.webhook_id, { status: d.status, error_message: d.error_message });
        }
      }

      const mapa: Record<string, WebhookHealthInfo> = {};
      for (const w of webhooks) {
        const u = ultima.get(w.id);
        if (!u) {
          mapa[w.id] = { health: w.active ? "ativo" : "desativado-por-erro", motivo: null };
        } else if (u.status === "failed") {
          mapa[w.id] = { health: "desativado-por-erro", motivo: u.error_message };
        } else if (u.status === "retrying") {
          mapa[w.id] = { health: "com-falhas", motivo: u.error_message };
        } else {
          mapa[w.id] = { health: w.active ? "ativo" : "desativado-por-erro", motivo: null };
        }
      }
      return mapa;
    },
  });

  return query;
}

export function useWebhooks() {
  const { user } = useAuth();
  const { activeOrgId } = useActiveOrganization();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["webhooks", user?.id, activeOrgId],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await db.from("webhooks").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Webhook[];
    },
  });

  const createWebhook = useMutation({
    mutationFn: async (input: { name: string; url: string; events: string[] }) => {
      const { error } = await db.from("webhooks").insert({
        name: input.name, url: input.url, events: input.events,
      });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["webhooks", user?.id] }); toast.success("Webhook criado"); },
    onError: (e: Error) => toast.error("Erro", { description: traduzirErroTecnico(e) }),
  });

  const updateWebhook = useMutation({
    mutationFn: async ({ id, ...patch }: Partial<Webhook> & { id: string }) => {
      const { data, error } = await db.from("webhooks").update(patch).eq("id", id).select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "Só administradores podem alterar webhooks.");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["webhooks", user?.id] }),
    onError: (e: Error) => toast.error("Erro ao atualizar webhook", { description: traduzirErroTecnico(e) }),
  });

  const deleteWebhook = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await db.from("webhooks").delete().eq("id", id).select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "Só administradores podem remover webhooks.");
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["webhooks", user?.id] }); toast.success("Webhook removido"); },
    onError: (e: Error) => toast.error("Erro ao remover webhook", { description: traduzirErroTecnico(e) }),
  });

  return { ...query, createWebhook, updateWebhook, deleteWebhook };
}

export function useWebhookDeliveries(webhookId: string | null) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["webhook_deliveries", webhookId],
    enabled: !!webhookId && !!user,
    refetchInterval: 10_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("webhook_deliveries")
        .select("*")
        .eq("webhook_id", webhookId!)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as WebhookDelivery[];
    },
  });

  const replay = useMutation({
    mutationFn: async (deliveryId: string) => {
      // Reset delivery state so the dispatcher will pick it up even if it
      // previously hit MAX_ATTEMPTS or was marked as failed.
      const { data: resetRows, error: resetErr } = await supabase
        .from("webhook_deliveries")
        .update({
          status: "pending",
          attempts: 0,
          next_retry_at: new Date().toISOString(),
          error_message: null,
          status_code: null,
          response_body: null,
          delivered_at: null,
        })
        .eq("id", deliveryId)
        .select("id");
      if (resetErr) throw resetErr;
      exigirLinhaGravada(resetRows, "Só administradores podem reenviar entregas.");

      const { data, error } = await supabase.functions.invoke("webhook-dispatcher", {
        body: { delivery_id: deliveryId },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["webhook_deliveries", webhookId] }); toast.success("Reenvio disparado"); },
    onError: (e: Error) => toast.error("Falha no reenvio", { description: traduzirErroTecnico(e) }),
  });

  return { ...query, replay };
}