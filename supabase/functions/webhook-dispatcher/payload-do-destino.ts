// Adaptador de payload para destinos de chat (G7).
//
// O dispatcher mandava o JSON cru `{event, data, timestamp}` para qualquer
// destino. O Incoming Webhook do Slack exige `text` (ou `blocks`) e responde
// `400 invalid_payload` a qualquer outro corpo; o Teams exige `text` ou
// `sections`; o Discord exige `content` ou `embeds`. Sem esta traducao, quem
// colava a URL de um webhook do Slack no cadastro de webhooks recebia 400 e a
// entrega ia para a fila morta -- o recurso parecia pronto e nao funcionava.
//
// A deteccao e pelo HOST da URL, nao por uma coluna nova: o webhook do Slack
// sempre chega em `hooks.slack.com`, o do Teams/Discord/Google Chat nos seus
// dominios fixos. Isso funciona para os webhooks ja cadastrados, sem migracao
// nem pedir para o cliente reconfigurar. Destino desconhecido continua
// recebendo o JSON cru -- o contrato de quem ja integra nao muda.

export type PayloadDoEvento = {
  event?: string;
  data?: Record<string, unknown>;
  timestamp?: string;
  [k: string]: unknown;
};

export type FormatoDoDestino =
  "slack" | "teams" | "discord" | "google_chat" | "generico";

export function formatoDoDestino(url: string): FormatoDoDestino {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return "generico";
  }
  if (host === "hooks.slack.com" || host.endsWith(".slack.com")) return "slack";
  if (host.endsWith(".webhook.office.com") || host.endsWith(".office.com"))
    return "teams";
  if (
    host === "discord.com" ||
    host === "discordapp.com" ||
    host.endsWith(".discord.com")
  )
    return "discord";
  if (host === "chat.googleapis.com") return "google_chat";
  return "generico";
}

const resumoDoEvento = (p: PayloadDoEvento): string => {
  const partes: string[] = [];
  if (p.event) partes.push(String(p.event));
  const d = p.data ?? {};
  const rotulo = d.name ?? d.title ?? d.email ?? d.nome ?? d.id;
  if (rotulo !== undefined && rotulo !== null && rotulo !== "")
    partes.push(String(rotulo));
  return partes.length ? partes.join(" — ") : "Evento LUX IA";
};

// Campos que o adaptador mostra como pares chave/valor. Escolhidos por serem os
// que o cliente procura no aviso; o resto do objeto continua disponivel em
// `attachments`/`fields` limitado a 8 linhas, para o payload nao estourar o
// limite do destino.
const PRIORITARIOS = [
  "name",
  "title",
  "email",
  "phone",
  "cnpj",
  "sector",
  "stage",
  "status",
  "url",
];
const MAXIMO_CAMPOS = 8;

const campos = (p: PayloadDoEvento): Array<{ nome: string; valor: string }> => {
  const d = p.data ?? {};
  const saida: Array<{ nome: string; valor: string }> = [];
  for (const k of PRIORITARIOS) {
    const v = d[k];
    if (v !== undefined && v !== null && v !== "")
      saida.push({ nome: k, valor: String(v) });
  }
  for (const [k, v] of Object.entries(d)) {
    if (saida.length >= MAXIMO_CAMPOS) break;
    if (PRIORITARIOS.includes(k)) continue;
    if (v === null || v === undefined || typeof v === "object") continue;
    saida.push({ nome: k, valor: String(v) });
  }
  return saida.slice(0, MAXIMO_CAMPOS);
};

/** Converte o evento no corpo que o destino entende. `generico` devolve o proprio objeto. */
export function adaptarPayload(url: string, payload: PayloadDoEvento): unknown {
  const formato = formatoDoDestino(url);
  if (formato === "generico") return payload;

  const titulo = resumoDoEvento(payload);
  const pares = campos(payload);

  switch (formato) {
    case "slack":
      // `text` sempre presente: e o unico campo obrigatorio do Incoming Webhook.
      return {
        text: `*${titulo}*`,
        blocks: [
          { type: "section", text: { type: "mrkdwn", text: `*${titulo}*` } },
          ...(pares.length
            ? [
                {
                  type: "section",
                  fields: pares.map((c) => ({
                    type: "mrkdwn",
                    text: `*${c.nome}*\n${c.valor}`,
                  })),
                },
              ]
            : []),
        ],
      };
    case "teams":
      // MessageCard antigo funciona nos dois tipos de webhook do Teams.
      return {
        "@type": "MessageCard",
        "@context": "https://schema.org/extensions",
        summary: titulo,
        themeColor: "0076D7",
        title: titulo,
        sections: pares.length
          ? [{ facts: pares.map((c) => ({ name: c.nome, value: c.valor })) }]
          : undefined,
      };
    case "discord":
      return {
        content: `**${titulo}**`,
        embeds: pares.length
          ? [
              {
                title: titulo,
                color: 0x0076d7,
                fields: pares.map((c) => ({
                  name: c.nome,
                  value: c.valor,
                  inline: true,
                })),
              },
            ]
          : [],
      };
    case "google_chat":
      return {
        text: `*${titulo}*\n${pares
          .map((c) => `• *${c.nome}*: ${c.valor}`)
          .join("\n")}`,
      };
  }
}
