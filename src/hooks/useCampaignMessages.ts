import { useQuery } from "@tanstack/react-query";
import { db } from "@/integrations/supabase/withOrg";

export type DeliveryStatus = "sending" | "sent" | "failed";

/**
 * Uma linha de `campaign_messages`: o registro que o campaign-dispatch grava
 * ANTES de enviar (reserva `sending`) e confirma depois (`sent`) ou marca
 * `failed` com o motivo. A tabela guarda o que de fato saiu por destinatario e
 * etapa; o resumo por campanha (`campaigns.sent`) nao permite auditar isso.
 */
export interface CampaignMessageRow {
  id: string;
  subject: string | null;
  step_index: number;
  delivery_status: string | null;
  sent_at: string;
  sending_started_at: string | null;
  send_error: string | null;
  provider: string | null;
  /** G9: canal do registro — `email` (default), `whatsapp` ou `sms`. */
  channel: string;
  /** G9: vínculo com o envio correspondente em `message_logs`. */
  message_log_id: string | null;
  recipient_id: string;
  campaign_recipients: { email: string; full_name: string | null } | null;
}

/** Teto de linhas por abertura: a tela ordena do mais recente para o mais antigo. */
export const CAMPAIGN_MESSAGES_LIMIT = 500;

export function useCampaignMessages(campaignId: string | null) {
  return useQuery({
    queryKey: ["campaign-messages", campaignId],
    enabled: !!campaignId,
    queryFn: async () => {
      const { data, error } = await db
        .from("campaign_messages")
        .select(
          "id, subject, step_index, delivery_status, sent_at, sending_started_at, send_error, provider, channel, message_log_id, recipient_id, campaign_recipients(email, full_name)",
        )
        .eq("campaign_id", campaignId!)
        .order("created_at", { ascending: false })
        .limit(CAMPAIGN_MESSAGES_LIMIT);
      if (error) throw error;
      return (data ?? []) as unknown as CampaignMessageRow[];
    },
  });
}