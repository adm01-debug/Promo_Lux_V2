// E065 (Q03-061, A-132): reserva, envio e confirmacao de UM destinatario,
// extraidos de `processCampaign` para poderem ser testados com provedor
// injetavel. O contrato e curto de proposito:
//
//  1. RESERVAR antes de enviar (`campaign_messages`, delivery_status 'sending').
//     O indice unico (recipient_id, step_index) torna a reserva exclusiva. Se
//     outra execucao ja reservou, o banco recusa com 23505.
//  2. Se a reserva estiver em 'failed' (o provedor recusou antes), a tentativa
//     anterior foi segura: retoma (UPDATE ... RETURNING) e envia. Se estiver
//     em 'sending', 'sent' ou 'needs_review', NAO envia — o e-mail pode estar
//     no ar — e o destinatario sai do topo da fila.
//  3. Enviado: confirma a reserva com os IDs do provedor.
//  4. Provedor recusou: libera a reserva como 'failed' (reenvio seguro) e
//     agenda nova tentativa. Ao esgotar o limite por etapa, o destinatario e
//     marcado como falho e nao volta a fila.
//
// Nada aqui chama o provedor de verdade: quem envia e o `enviar` recebido.

/** Teto de tentativas por etapa antes de marcar o destinatario como falho. */
export const MAX_TENTATIVAS_POR_ETAPA = 3;
/** Espera entre tentativas da mesma etapa. */
export const ESPERA_NOVA_TENTATIVA_MS = 60 * 60 * 1000;

export interface DadosReserva {
  organization_id: string;
  user_id: string;
  campaign_id: string;
  recipient_id: string;
  email_account_id: string;
  step_index: number;
  provider: string;
  subject: string;
  sent_at: string;
  delivery_status: "sending";
  sending_started_at: string;
}

export interface MetaEnvio {
  providerMessageId: string | null;
  rfc822MessageId: string | null;
  threadId: string | null;
}

/** Envia o e-mail pelo provedor. Lanca erro se o provedor recusar. */
export type Enviar = () => Promise<MetaEnvio>;

export type SituacaoEnvio =
  | "enviado"
  | "recusado"
  | "esgotado"
  | "reserva_de_outra_execucao"
  | "reserva_em_andamento";

export interface ResultadoEnvio {
  situacao: SituacaoEnvio;
  message_id: string | null;
  erro: string | null;
  tentativas: number;
}

/** Forma minima de um cliente Supabase (o de service_role, em producao). */
export interface BancoDeEnvio {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- builder encadeavel do supabase-js
  from: (tabela: string) => any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- chamada rpc do supabase-js
  rpc: (nome: string, args: Record<string, unknown>) => any;
}

/** 23505 = unique_violation: outra execucao reservou a mesma etapa. */
export function ehViolacaoDeUnicidade(erro: unknown): boolean {
  const e = erro as { code?: string; message?: string } | null;
  if (!e) return false;
  if (e.code === "23505") return true;
  return /duplicate key|unique/i.test(e.message ?? "");
}

/**
 * Proxima execucao deste destinatario. Passado o limite da etapa, ele sai da
 * fila: agendar nova tentativa de novo so faria o motor insistir para sempre
 * num endereco que o provedor ja recusou varias vezes.
 */
export function proximaTentativa(
  tentativas: number,
  agora: number = Date.now(),
): { next_action_at: string; completed: false; esgotado: boolean } {
  const esgotado = tentativas >= MAX_TENTATIVAS_POR_ETAPA;
  return {
    next_action_at: new Date(
      esgotado ? agora : agora + ESPERA_NOVA_TENTATIVA_MS,
    ).toISOString(),
    completed: false,
    esgotado,
  };
}

async function retomarReserva(
  banco: BancoDeEnvio,
  reserva: DadosReserva,
  iniciadaEm: string,
): Promise<string | null> {
  const { data, error } = await banco
    .from("campaign_messages")
    .update({
      delivery_status: "sending",
      sending_started_at: iniciadaEm,
      send_error: null,
    })
    .eq("recipient_id", reserva.recipient_id)
    .eq("step_index", reserva.step_index)
    .eq("delivery_status", "failed");
  if (error) throw new Error(`retomar reserva: ${error.message}`);
  const linhas = Array.isArray(data) ? data : data ? [data] : [];
  return linhas.length > 0 ? String((linhas[0] as { id: string }).id) : null;
}

async function tentativasDaEtapa(
  banco: BancoDeEnvio,
  recipientId: string,
  stepIndex: number,
): Promise<number> {
  const { count, error } = await banco
    .from("campaign_messages")
    .select("id", { count: "exact", head: true })
    .eq("recipient_id", recipientId)
    .eq("step_index", stepIndex);
  if (error) return 1; // nao deixa a contagem derrubar o envio
  return typeof count === "number" ? count : 1;
}

/**
 * Reserva, envia e confirma a etapa de UM destinatario. Nunca lanca por falha
 * do provedor: devolve a situacao para o chamador decidir a mensagem do lote.
 */
export async function enviarEtapa(
  banco: BancoDeEnvio,
  reserva: DadosReserva,
  enviar: Enviar,
): Promise<ResultadoEnvio> {
  const base: ResultadoEnvio = {
    situacao: "enviado",
    message_id: null,
    erro: null,
    tentativas: 1,
  };

  const { data: reservada, error: reservaErr } = await banco
    .from("campaign_messages")
    .insert(reserva)
    .select("id")
    .maybeSingle();

  let reservaId: string | null;
  let tentativas = 1;

  if (reservaErr) {
    if (!ehViolacaoDeUnicidade(reservaErr)) {
      throw new Error(
        `reserva de ${reserva.recipient_id}: ${reservaErr.message}`,
      );
    }
    tentativas = await tentativasDaEtapa(
      banco,
      reserva.recipient_id,
      reserva.step_index,
    );
    reservaId = await retomarReserva(
      banco,
      reserva,
      reserva.sending_started_at,
    );
    if (!reservaId) {
      // Ja existe reserva em sending/sent/needs_review: nao envia. Sai do topo
      // da fila para nao ocupar o lote a cada ciclo.
      await banco.rpc("advance_recipient_step", {
        _recipient_id: reserva.recipient_id,
        _next_step: reserva.step_index,
        _next_action_at: new Date(
          Date.now() + ESPERA_NOVA_TENTATIVA_MS,
        ).toISOString(),
        _completed: false,
        _error: null,
      });
      return { ...base, situacao: "reserva_em_andamento", tentativas };
    }
  } else {
    reservaId = (reservada as { id?: string } | null)?.id ?? null;
  }

  try {
    const meta = await enviar();
    if (reservaId) {
      await banco
        .from("campaign_messages")
        .update({
          delivery_status: "sent",
          provider: reserva.provider,
          provider_message_id: meta.providerMessageId,
          rfc822_message_id: meta.rfc822MessageId,
          thread_id: meta.threadId,
          send_error: null,
        })
        .eq("id", reservaId);
    }
    return { ...base, message_id: reservaId, tentativas };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    // Provedor recusou com certeza: a reserva pode ser retomada sem duplicar.
    if (reservaId) {
      await banco
        .from("campaign_messages")
        .update({ delivery_status: "failed", send_error: msg.slice(0, 500) })
        .eq("id", reservaId)
        .eq("delivery_status", "sending");
    }
    const proxima = proximaTentativa(tentativas);
    await banco.rpc("advance_recipient_step", {
      _recipient_id: reserva.recipient_id,
      _next_step: reserva.step_index,
      _next_action_at: proxima.next_action_at,
      _completed: false,
      _error: msg.slice(0, 500),
    });
    if (proxima.esgotado) {
      await banco
        .from("campaign_recipients")
        .update({ status: "failed" })
        .eq("id", reserva.recipient_id);
    }
    return {
      ...base,
      situacao: proxima.esgotado ? "esgotado" : "recusado",
      message_id: reservaId,
      erro: msg,
      tentativas,
    };
  }
}
