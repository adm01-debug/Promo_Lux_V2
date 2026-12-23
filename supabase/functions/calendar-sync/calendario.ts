// Traducao entre a tarefa do deal e o evento no provedor, para os dois lados.
// Nada aqui toca a rede: o que e decidido (empurrar? aceitar? ignorar?) sai
// pronto para o `index.ts` so executar. Assim o risco da sincronizacao fica
// coberto por teste offline, e nao por tentativa contra a API do provedor.

export type Provedor = "gmail" | "outlook";

export interface Tarefa {
  id: string;
  title: string;
  description: string | null;
  due_at: string;
  completed: boolean;
  updated_at: string;
  organization_id: string;
}

export interface Evento {
  id: string;
  titulo: string;
  descricao: string | null;
  inicio: string;
  fim: string | null;
  concluido: boolean;
  atualizadoEm: string | null;
  cancelado: boolean;
}

export interface Vinculo {
  evento_id: string;
  versao_enviada: string | null;
  versao_recebida: string | null;
  last_synced_at: string | null;
}

const DURACAO_PADRAO_MS = 30 * 60 * 1000;

/** Hash estavel do que importa no evento. Ordem de campos fixa para o hash nao mudar sozinho. */
export async function versaoDoConteudo(e: Evento): Promise<string> {
  const canonico = JSON.stringify([
    e.titulo,
    e.descricao ?? "",
    e.inicio,
    e.fim ?? "",
    e.concluido,
    e.cancelado,
  ]);
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(canonico),
  );
  return [...new Uint8Array(buf)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function eventoDaTarefa(t: Tarefa, id: string): Evento {
  const inicio = new Date(t.due_at);
  return {
    id,
    titulo: t.title,
    descricao: t.description ?? null,
    inicio: inicio.toISOString(),
    fim: new Date(inicio.getTime() + DURACAO_PADRAO_MS).toISOString(),
    // O provedor nao tem "concluido" universal: o Google usa status=confirmed e
    // o Outlook o campo `isCompleted` do evento. Aqui a ideia e a mesma.
    concluido: t.completed,
    atualizadoEm: t.updated_at,
    cancelado: false,
  };
}

/**
 * Compara os dois lados e diz o que fazer.
 *
 * Regra que evita sobrescrita cruzada: cada lado e comparado com a versao que
 * ja foi sincronizada. Se os dois mudaram desde a ultima sincronizacao, quem
 * mudou por ultimo vence (`updated_at` mais recente) -- e o que o usuario
 * acabou de fazer, nos dois casos.
 */
export interface Decisao {
  empurrar: boolean;
  aceitar: boolean;
  motivo: string;
}

export async function decidir(
  tarefa: Tarefa,
  evento: Evento,
  vinculo: Vinculo,
): Promise<Decisao> {
  if (evento.cancelado) {
    // Evento apagado na agenda e decisao do usuario la; nao ressuscita criando
    // outro, senao a agenda vira zumbi. A tarefa fica sem vinculo.
    return {
      empurrar: false,
      aceitar: false,
      motivo: "evento_apagado_no_provedor",
    };
  }

  const versaoTarefa = await versaoDoConteudo(
    eventoDaTarefa(tarefa, evento.id),
  );
  const versaoEvento = await versaoDoConteudo(evento);

  const tarefaMudou = versaoTarefa !== vinculo.versao_enviada;
  const eventoMudou = versaoEvento !== vinculo.versao_recebida;

  if (!tarefaMudou && !eventoMudou)
    return { empurrar: false, aceitar: false, motivo: "sem_mudanca" };

  if (tarefaMudou && !eventoMudou)
    return { empurrar: true, aceitar: false, motivo: "tarefa_mudou" };
  if (!tarefaMudou && eventoMudou)
    return { empurrar: false, aceitar: true, motivo: "evento_mudou" };

  // Os dois mudaram: vence o mais recente. `atualizadoEm` ausente conta como antigo.
  const tTarefa = Date.parse(tarefa.updated_at);
  const tEvento = evento.atualizadoEm ? Date.parse(evento.atualizadoEm) : 0;
  if (Number.isFinite(tEvento) && tEvento > tTarefa) {
    return {
      empurrar: false,
      aceitar: true,
      motivo: "ambos_mudaram_evento_mais_recente",
    };
  }
  return {
    empurrar: true,
    aceitar: false,
    motivo: "ambos_mudaram_tarefa_mais_recente",
  };
}

/** Corpo do evento no formato do Google Calendar (events.insert / events.update). */
export function corpoGoogle(e: Evento) {
  return {
    summary: e.titulo,
    description: e.descricao ?? "",
    start: { dateTime: e.inicio },
    end: { dateTime: e.fim ?? e.inicio },
    status: e.cancelado ? "cancelled" : "confirmed",
    extendedProperties: { private: { lux_concluido: e.concluido ? "1" : "0" } },
  };
}

/** Corpo do evento no formato do Microsoft Graph (me/events). */
export function corpoOutlook(e: Evento) {
  return {
    subject: e.titulo,
    body: { contentType: "text", content: e.descricao ?? "" },
    start: { dateTime: e.inicio, timeZone: "UTC" },
    end: { dateTime: e.fim ?? e.inicio, timeZone: "UTC" },
    isCompleted: e.concluido,
    isCancelled: e.cancelado,
  };
}

/** Le um evento de qualquer um dos dois provedores para o formato comum. */
export function eventoDoProvedor(
  bruto: Record<string, unknown>,
  provedor: Provedor,
): Evento | null {
  if (provedor === "gmail") {
    const inicio = bruto.start as
      { dateTime?: string; date?: string } | undefined;
    const fim = bruto.end as { dateTime?: string; date?: string } | undefined;
    const inicioIso =
      inicio?.dateTime ??
      (inicio?.date ? `${inicio.date}T00:00:00.000Z` : null);
    if (!inicioIso) return null;
    const privado = (
      bruto.extendedProperties as
        { private?: Record<string, string> } | undefined
    )?.private;
    return {
      id: String(bruto.id ?? ""),
      titulo: String(bruto.summary ?? ""),
      descricao: bruto.description ? String(bruto.description) : null,
      inicio: new Date(inicioIso).toISOString(),
      fim: fim?.dateTime ? new Date(fim.dateTime).toISOString() : null,
      concluido: privado?.lux_concluido === "1",
      atualizadoEm: bruto.updated ? String(bruto.updated) : null,
      cancelado: bruto.status === "cancelled",
    };
  }

  const inicio = bruto.start as { dateTime?: string } | undefined;
  if (!inicio?.dateTime) return null;
  const fim = bruto.end as { dateTime?: string } | undefined;
  const corpo = bruto.body as { content?: string } | undefined;
  return {
    id: String(bruto.id ?? ""),
    titulo: String(bruto.subject ?? ""),
    descricao: corpo?.content ? corpo.content : null,
    // Graph devolve sem fuso quando `timeZone` nao vem preenchido; tratamos como UTC,
    // que e o mesmo fuso em que empurramos.
    inicio: new Date(
      /[zZ]|[+-]\d\d:\d\d$/.test(inicio.dateTime)
        ? inicio.dateTime
        : `${inicio.dateTime}Z`,
    ).toISOString(),
    fim: fim?.dateTime
      ? new Date(
          /[zZ]|[+-]\d\d:\d\d$/.test(fim.dateTime)
            ? fim.dateTime
            : `${fim.dateTime}Z`,
        ).toISOString()
      : null,
    concluido: bruto.isCompleted === true,
    atualizadoEm: bruto.lastModifiedDateTime
      ? String(bruto.lastModifiedDateTime)
      : null,
    cancelado: bruto.isCancelled === true,
  };
}

/** Aplica no lado LUX o que veio do provedor. So os campos que a agenda controla. */
export function tarefaDoEvento(e: Evento, atual: Tarefa): Partial<Tarefa> {
  return {
    title: e.titulo || atual.title,
    description: e.descricao,
    due_at: e.inicio,
    completed: e.concluido,
  };
}
