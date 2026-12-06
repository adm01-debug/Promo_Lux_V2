import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/auth-context";
import { toast } from "@/hooks/use-toast";

/**
 * Direito de eliminação do titular (etapa 152, achado G7-1).
 *
 * `docs/LGPD.md` prometia uma função "Excluir Conta" que não existia em lugar
 * nenhum do sistema. O fluxo agora existe e é reversível: abrir o pedido não
 * apaga nada — inicia o prazo legal de 30 dias e espelha um pedido DSAR de
 * `erasure` em cada organização do titular, atendido pelo motor que já existe
 * (`fulfill_dsar_request` → `erase_subject_data`, pseudonimização que preserva
 * a trilha de auditoria). Enquanto está pendente, o próprio titular cancela.
 *
 * Toda a decisão está no banco (migration 20261202081000): a frase de
 * confirmação é validada lá também, porque confirmação que vive só na tela não
 * protege ninguém de uma chamada direta à API.
 */
export const DELETION_CONFIRMATION_PHRASE = "EXCLUIR MINHA CONTA";

export type AccountDeletionStatus = "none" | "pending" | "cancelled" | "completed";

export interface AccountDeletionRequest {
  status: AccountDeletionStatus;
  requestId: string | null;
  requestedAt: string | null;
  dueAt: string | null;
  cancelledAt: string | null;
  completedAt: string | null;
  organizationsNotified: number;
  organizationsPending: number;
  daysRemaining: number;
}

interface AccountDeletionPayload {
  status?: string;
  request_id?: string | null;
  requested_at?: string | null;
  due_at?: string | null;
  cancelled_at?: string | null;
  completed_at?: string | null;
  organizations_notified?: number | null;
  organizations_pending?: number | null;
  days_remaining?: number | null;
}

function toCount(value: unknown): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0;
}

function asStatus(value: unknown): AccountDeletionStatus {
  return value === "pending" || value === "cancelled" || value === "completed" ? value : "none";
}

/** Normaliza o jsonb da RPC; status desconhecido vira "none" (sem pedido). */
export function parseAccountDeletionRequest(payload: unknown): AccountDeletionRequest {
  const p = (payload ?? {}) as AccountDeletionPayload;
  return {
    status: asStatus(p.status),
    requestId: p.request_id ?? null,
    requestedAt: p.requested_at ?? null,
    dueAt: p.due_at ?? null,
    cancelledAt: p.cancelled_at ?? null,
    completedAt: p.completed_at ?? null,
    organizationsNotified: toCount(p.organizations_notified),
    organizationsPending: toCount(p.organizations_pending),
    daysRemaining: toCount(p.days_remaining),
  };
}

function asError(e: unknown): Error {
  if (e instanceof Error) return e;
  return new Error(typeof e === "string" ? e : "Erro desconhecido");
}

export function useAccountDeletion() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const requestQuery = useQuery({
    queryKey: ["account-deletion-request", user?.id],
    enabled: !!user?.id,
    queryFn: async (): Promise<AccountDeletionRequest> => {
      const { data, error } = await supabase.rpc("my_account_deletion_request");
      if (error) throw error;
      return parseAccountDeletionRequest(data);
    },
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["account-deletion-request", user?.id] });
  };

  const requestDeletion = useMutation({
    mutationFn: async (input: { confirmation: string; reason?: string }) => {
      const { data, error } = await supabase.rpc("request_account_deletion", {
        _confirmation: input.confirmation,
        _reason: input.reason?.trim() ? input.reason.trim() : undefined,
      });
      if (error) throw error;
      return parseAccountDeletionRequest(data);
    },
    onSuccess: (result) => {
      invalidate();
      toast({
        title: "Pedido de eliminação registrado",
        description:
          result.organizationsNotified > 0
            ? `Prazo legal de 30 dias iniciado em ${result.organizationsNotified} organização(ões). Você pode cancelar enquanto estiver pendente.`
            : "Prazo legal de 30 dias iniciado. Você pode cancelar enquanto estiver pendente.",
      });
    },
    onError: (e) =>
      toast({
        title: "Falha ao registrar o pedido",
        description: asError(e).message,
        variant: "destructive",
      }),
  });

  const cancelDeletion = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("cancel_account_deletion");
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      invalidate();
      toast({
        title: "Pedido cancelado",
        description: "Sua conta continua ativa e os pedidos em aberto foram recusados.",
      });
    },
    onError: (e) =>
      toast({
        title: "Falha ao cancelar o pedido",
        description: asError(e).message,
        variant: "destructive",
      }),
  });

  return {
    request: requestQuery.data ?? null,
    isLoading: requestQuery.isLoading,
    isError: requestQuery.isError,
    refetch: requestQuery.refetch,
    requestDeletion,
    cancelDeletion,
  };
}

/** Item 47 (reverificacao 2026-12-05): uma linha por organizacao do pedido. */
export interface DeletionDsarStatus {
  requestId: string;
  organizationName: string;
  requestType: string;
  status: string;
  createdAt: string | null;
  dueAt: string | null;
  completedAt: string | null;
  daysRemaining: number;
}

export const DSAR_STATUS_LABEL: Record<string, string> = {
  pending: "Aguardando atendimento",
  processing: "Em atendimento",
  completed: "Atendido",
  rejected: "Recusado",
};

/**
 * Andamento do pedido em cada organizacao. `list_dsar_requests` e do
 * administrador; sem esta leitura o titular via "aguardando" sem saber onde.
 */
export function useDeletionDsarStatus(enabled: boolean) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["account-deletion-dsar-status", user?.id],
    enabled: enabled && !!user?.id,
    queryFn: async (): Promise<DeletionDsarStatus[]> => {
      const { data, error } = await supabase.rpc("my_deletion_dsar_status");
      if (error) throw error;
      return ((data ?? []) as Array<Record<string, unknown>>).map((r) => ({
        requestId: String(r.request_id ?? ""),
        organizationName: String(r.organization_name ?? "Organizacao"),
        requestType: String(r.request_type ?? "erasure"),
        status: String(r.status ?? "pending"),
        createdAt: (r.criado_em as string | null) ?? null,
        dueAt: (r.prazo_em as string | null) ?? null,
        completedAt: (r.atendido_em as string | null) ?? null,
        daysRemaining: Number(r.dias_restantes ?? 0),
      }));
    },
    staleTime: 60_000,
  });
}
