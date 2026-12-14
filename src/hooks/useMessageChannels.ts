import { useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { toast } from "@/hooks/use-toast";
import { exigirLinhaGravada } from "@/lib/write-guard";

/** G9 — canal de mensageria (WhatsApp Cloud API ou Twilio SMS). */
export type MessageChannelKind = "whatsapp" | "sms";

export interface MessageChannel {
  id: string;
  organization_id: string;
  channel: MessageChannelKind;
  name: string;
  account_ref: string;
  from_number: string | null;
  secret_hint: string | null;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SalvarCanalInput {
  id?: string | null;
  channel: MessageChannelKind;
  name: string;
  account_ref: string;
  from_number?: string | null;
  /** Ausente = preserva o token atual (edição sem redigitar o segredo). */
  secret?: string | null;
}

export interface EnviarMensagemInput {
  channelId: string;
  body: string;
  to?: string;
  dedupeKey?: string;
}

const COLUNAS =
  "id, organization_id, channel, name, account_ref, from_number, secret_hint, is_active, created_by, created_at, updated_at";

function asError(e: unknown): Error {
  if (e instanceof Error) return e;
  return new Error(typeof e === "string" ? e : "Erro desconhecido");
}

/**
 * Credenciais de WhatsApp/SMS da organização.
 *
 * A coluna `secret_ciphertext` nunca é selecionada: o front só lê o `secret_hint`
 * (4 últimos dígitos). Gravar passa por `message_channel_save`, que cifra no banco.
 */
export function useMessageChannels() {
  const { activeOrgId } = useActiveOrganization();
  const orgId = activeOrgId;
  const qc = useQueryClient();

  const canaisQuery = useQuery({
    queryKey: ["message-channels", orgId],
    enabled: !!orgId,
    queryFn: async (): Promise<MessageChannel[]> => {
      const { data, error } = await db
        .from("message_channels")
        .select(COLUNAS)
        .eq("organization_id", orgId!)
        .is("deleted_at", null)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as MessageChannel[];
    },
  });

  const salvar = useMutation({
    mutationFn: async (input: SalvarCanalInput) => {
      const { data, error } = await supabase.rpc("message_channel_save", {
        _channel_id: input.id ?? null,
        _channel: input.channel,
        _name: input.name,
        _account_ref: input.account_ref,
        _from_number: input.from_number ?? null,
        _secret: input.secret ?? null,
      });
      if (error) throw asError(error.message);
      exigirLinhaGravada(data ? [data] : null, "message_channels");
      return data as string;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["message-channels", orgId] });
      toast({ title: "Canal salvo", description: "A credencial foi cifrada no banco." });
    },
    onError: (e: Error) => {
      toast({ variant: "destructive", title: "Não foi possível salvar o canal", description: e.message });
    },
  });

  const alternarAtivo = useMutation({
    mutationFn: async ({ id, ativo }: { id: string; ativo: boolean }) => {
      const { data, error } = await db
        .from("message_channels")
        .update({ is_active: ativo })
        .eq("id", id)
        .select("id")
        .maybeSingle();
      if (error) throw asError(error.message);
      exigirLinhaGravada(data ? [data] : null, "message_channels");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["message-channels", orgId] }),
    onError: (e: Error) => {
      toast({ variant: "destructive", title: "Não foi possível alterar o canal", description: e.message });
    },
  });

  const remover = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await db
        .from("message_channels")
        .update({ deleted_at: new Date().toISOString(), is_active: false })
        .eq("id", id)
        .select("id")
        .maybeSingle();
      if (error) throw asError(error.message);
      exigirLinhaGravada(data ? [data] : null, "message_channels");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["message-channels", orgId] });
      toast({ title: "Canal removido" });
    },
    onError: (e: Error) => {
      toast({ variant: "destructive", title: "Não foi possível remover o canal", description: e.message });
    },
  });

  const recarregar = useCallback(() => {
    qc.invalidateQueries({ queryKey: ["message-channels", orgId] });
  }, [qc, orgId]);

  return {
    canais: canaisQuery.data ?? [],
    carregando: canaisQuery.isLoading,
    erro: canaisQuery.error ? asError(canaisQuery.error).message : null,
    recarregar,
    salvar,
    alternarAtivo,
    remover,
  };
}

/** Envia uma mensagem agora por um canal ativo (edge `message-send`). */
export async function enviarMensagem(input: EnviarMensagemInput) {
  const { data, error } = await supabase.functions.invoke("message-send", {
    body: {
      channel_id: input.channelId,
      body: input.body,
      to: input.to ?? undefined,
      dedupe_key: input.dedupeKey ?? undefined,
    },
  });
  if (error) {
    const detalhe = (data as { detail?: string; error?: string } | null)?.detail
      ?? (data as { error?: string } | null)?.error
      ?? error.message;
    throw new Error(detalhe);
  }
  return data as {
    ok: boolean;
    log_id?: string;
    channel?: string;
    provider_message_id?: string | null;
    deduplicado?: boolean;
  };
}