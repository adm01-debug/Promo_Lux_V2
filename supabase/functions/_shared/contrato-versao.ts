// Versão do contrato dos webhooks e endpoints públicos (v1 / v2).
//
// Problema que este módulo resolve: o corpo que sai nos webhooks é
// `{ event, data, timestamp }` desde a primeira versão e não tem como evoluir.
// Hoje, acrescentar `organization_id` ou renomear `data` quebraria todo cliente
// integrado de uma vez — não existe nem um número de versão no envelope, nem um
// jeito de o cliente pedir o formato antigo durante a transição. O mesmo vale na
// entrada: `extension-ingest`, `scim` e `public-api` aceitam um formato só.
//
// A assinatura HMAC já tem v1 e v2 convivendo (`X-Webhook-Signature` e
// `X-Webhook-Signature-V2`, docs/webhooks.md). O CORPO não tinha. Este módulo
// fecha essa lacuna no mesmo modelo: as duas versões no ar, a antiga marcada
// como descontinuada com data de corte, e nada muda para quem não pediu.
//
// Entrada (endpoint recebendo): o cliente pede a versão em
// `X-Contract-Version: v2`, em `?contract_version=v2` ou no primeiro segmento
// do caminho (`/public-api/v2/leads`). Sem pedido nenhum → `padrao` da
// política, que é sempre a MAIS ANTIGA ainda suportada: cliente que não sabe de
// versão nenhuma continua recebendo o que recebia.
//
// Saída (webhook sendo despachado): a versão vem do cadastro do webhook. Coluna
// ausente ou nula → v1, pelo mesmo motivo.
//
// Descontinuar é declarativo (`descontinuadas`), e sai nos cabeçalhos
// `Deprecation` e `Sunset` (RFC 9745 / RFC 8594) em toda resposta e em toda
// entrega: o integrador descobre pelo próprio tráfego, sem depender de e-mail.

import { respostaDeValidacao, type ErroDeCampo } from "./contrato.ts";

/** Versões que existem. Acrescentar v3 é só estender esta união. */
export type VersaoContrato = "v1" | "v2";

export const VERSOES_CONHECIDAS: readonly VersaoContrato[] = ["v1", "v2"];

/** Cabeçalho em que o cliente pede a versão, e em que a resposta a confirma. */
export const CABECALHO_VERSAO = "x-contract-version";

/** Parâmetro equivalente, para cliente que não controla cabeçalho (webview, form). */
export const PARAM_VERSAO = "contract_version";

/** Cabeçalho que marca a entrega/resposta como de versão descontinuada. */
export const CABECALHO_DEPRECIACAO = "deprecation";

/** Data de corte, em que a versão descontinuada para de responder. */
export const CABECALHO_SUNSET = "sunset";

/** Aviso de descontinuação de uma versão. Datas em texto, nunca calculadas. */
export interface AvisoDeDescontinuacao {
  /** Data em que a versão foi marcada como descontinuada (ISO, só a data). */
  desde: string;
  /** Data de corte, em formato de data HTTP (IMF-fixdate), como manda a RFC 8594. */
  sunset: string;
  /** Versão que substitui esta. */
  substituta: VersaoContrato;
  /** Documento que explica a migração. */
  documentacao?: string;
}

/** Política de versão de um endpoint ou de um webhook. */
export interface PoliticaDeVersao {
  /** Versões aceitas agora. Ordem não importa. */
  suportadas: readonly VersaoContrato[];
  /**
   * Versão usada quando o cliente não pede nenhuma. Tem de ser a mais antiga
   * ainda suportada: trocar isto por `v2` quebra todo cliente silenciosamente.
   */
  padrao: VersaoContrato;
  descontinuadas?: Partial<Record<VersaoContrato, AvisoDeDescontinuacao>>;
}

/** Versão pedida, sem julgar se é válida. `null` quando o cliente não pediu. */
export function versaoPedida(req: Request): string | null {
  const doCabecalho = req.headers.get(CABECALHO_VERSAO);
  if (doCabecalho && doCabecalho.trim() !== "")
    return doCabecalho.trim().toLowerCase();

  let url: URL;
  try {
    url = new URL(req.url);
  } catch {
    return null;
  }

  const doParam =
    url.searchParams.get(PARAM_VERSAO) ?? url.searchParams.get("v");
  if (doParam && doParam.trim() !== "") return doParam.trim().toLowerCase();

  // Caminho: /functions/v1/<funcao>/v2/... — o `v1` do gateway do Supabase é
  // fixo e NÃO é versão de contrato, por isso só segmento depois do nome da
  // função conta. Procura-se o primeiro `v<n>` a partir do terceiro segmento.
  const partes = url.pathname.split("/").filter((p) => p !== "");
  for (let i = 2; i < partes.length; i++) {
    const p = partes[i].toLowerCase();
    if (/^v\d+$/.test(p)) return p;
  }
  return null;
}

/** Cabeçalhos de versão (e de descontinuação, quando for o caso). */
export function cabecalhosDeVersao(
  versao: VersaoContrato,
  politica: PoliticaDeVersao,
): Record<string, string> {
  const saida: Record<string, string> = { [CABECALHO_VERSAO]: versao };
  const aviso = politica.descontinuadas?.[versao];
  if (!aviso) return saida;
  // RFC 9745: `Deprecation` carrega a data em que passou a valer.
  saida[CABECALHO_DEPRECIACAO] = aviso.desde;
  saida[CABECALHO_SUNSET] = aviso.sunset;
  const link = aviso.documentacao
    ? `<${aviso.documentacao}>; rel="deprecation"`
    : undefined;
  if (link) saida["link"] = link;
  return saida;
}

export type ResultadoDeVersao =
  | {
      ok: true;
      versao: VersaoContrato;
      cabecalhos: Record<string, string>;
      descontinuada: boolean;
    }
  | { ok: false; resposta: Response };

/**
 * Resolve a versão de um pedido. Versão desconhecida ou fora da política vira
 * 422 no MESMO formato das falhas de campo (`fields` aponta o cabeçalho), em
 * vez de um 400 com texto solto: para quem integra, pedir `v9` é mandar um
 * valor não aceito, e o tratamento no cliente é o mesmo.
 */
export function resolverVersao(
  req: Request,
  politica: PoliticaDeVersao,
  opcoes: { escopo?: string; headers?: Record<string, string> } = {},
): ResultadoDeVersao {
  const pedida = versaoPedida(req);
  const versao = (pedida ?? politica.padrao) as VersaoContrato;

  if (!politica.suportadas.includes(versao)) {
    const aceitas = [...politica.suportadas].join(", ");
    const fields: ErroDeCampo[] = [
      {
        field: CABECALHO_VERSAO,
        code: "valor_nao_aceito",
        message: `Versão de contrato não suportada. Aceitas: ${aceitas}.`,
      },
    ];
    return {
      ok: false,
      resposta: respostaDeValidacao({
        fields,
        escopo: opcoes.escopo,
        headers: {
          ...(opcoes.headers ?? {}),
          [CABECALHO_VERSAO]: politica.padrao,
        },
        mensagem: "Versão de contrato não suportada.",
      }),
    };
  }

  return {
    ok: true,
    versao,
    cabecalhos: {
      ...(opcoes.headers ?? {}),
      ...cabecalhosDeVersao(versao, politica),
    },
    descontinuada: Boolean(politica.descontinuadas?.[versao]),
  };
}

/**
 * Versão do contrato de SAÍDA de um webhook cadastrado.
 *
 * Coluna `contract_version` ausente, nula ou fora da política → `padrao`. É o
 * que mantém este módulo utilizável antes de a coluna existir: enquanto a
 * migration não for aplicada, todo webhook segue em v1, que é o formato de
 * hoje. Valor inválido no banco também cai em `padrao` em vez de derrubar a
 * entrega — webhook não entregue é pior que webhook entregue na versão antiga.
 */
export function versaoDoWebhook(
  cadastro: { contract_version?: unknown } | null | undefined,
  politica: PoliticaDeVersao,
): VersaoContrato {
  const bruto = cadastro?.contract_version;
  if (typeof bruto !== "string") return politica.padrao;
  const normalizada = bruto.trim().toLowerCase() as VersaoContrato;
  return politica.suportadas.includes(normalizada)
    ? normalizada
    : politica.padrao;
}

/** Evento como o dispatcher monta hoje. */
export interface EventoDeWebhook {
  event: string;
  data: Record<string, unknown>;
  timestamp: string;
  /** Id da entrega. Só o envelope v2 expõe. */
  delivery_id?: string;
  organization_id?: string | null;
}

/**
 * Envelope do evento na versão pedida.
 *
 * v1 — exatamente o que sempre saiu: `{ event, data, timestamp }`, sem campo
 *      novo nenhum. Acrescentar chave aqui é mudança de contrato disfarçada:
 *      cliente com schema estrito recusa o corpo.
 * v2 — envelope com identidade e versão explícitas: a entrega passa a ser
 *      idempotente do lado do cliente (`id`) e o payload carrega a organização,
 *      que em v1 só dava para inferir pelo conteúdo de `data`.
 */
export function envelopeDoEvento(
  versao: VersaoContrato,
  evento: EventoDeWebhook,
): Record<string, unknown> {
  if (versao === "v1") {
    return {
      event: evento.event,
      data: evento.data,
      timestamp: evento.timestamp,
    };
  }
  return {
    contract_version: "v2",
    id: evento.delivery_id ?? null,
    type: evento.event,
    occurred_at: evento.timestamp,
    organization_id: evento.organization_id ?? null,
    data: evento.data,
  };
}
