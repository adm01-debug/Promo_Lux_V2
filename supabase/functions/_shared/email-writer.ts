// I4 (docs/auditoria-planejado/02-gaps-enterprise.md): escrita de e-mail em
// lote. O `ai-agent` e um chat unico com o contexto das top 10 empresas; aqui a
// logica pura da geracao em lote fica separada do IO para poder ser testada
// pelo vitest (o `index.ts` das edges fica fora da suite, por convencao).

import { personalizarModelo, type DadosModelo } from "./template-campanha.ts";

/** Um destinatario a receber texto personalizado. */
export interface DestinatarioDoLote {
  /** `campaign_recipients.id`. */
  recipient_id: string;
  email: string;
  full_name: string | null;
  /** `companies.name` da empresa do destinatario, quando houver. */
  empresa: string | null;
  segmento: string | null;
  cidade: string | null;
  cargo: string | null;
  ipc_score: number | null;
}

/** O que o modelo devolveu para um destinatario. */
export interface TextoPersonalizado {
  recipient_id: string;
  subject: string;
  body: string;
}

export const LIMITE_POR_LOTE = 25;
export const TONS_VALIDOS = ["consultivo", "direto", "amigavel", "formal"] as const;
export type Tom = typeof TONS_VALIDOS[number];

export function ehTomValido(valor: unknown): valor is Tom {
  return typeof valor === "string" && (TONS_VALIDOS as readonly string[]).includes(valor);
}

/** Instrucao do sistema usada em toda geracao: mesma forma de saida sempre. */
export const PROMPT_SISTEMA = `Voce escreve e-mails de prospeccao B2B em portugues do Brasil para o LUX IA.
Devolva APENAS um JSON valido, sem markdown, no formato:
{"subject": "assunto curto (max 70 caracteres)", "body": "corpo em texto simples (max 900 caracteres)"}

Regras:
- Texto simples, sem HTML, sem imagens e sem anexos.
- O corpo comeca com uma saudacao usando o primeiro nome do contato, quando existir.
- Uma ideia por paragrafo, no maximo 4 paragrafos curtos.
- Mencione algo concreto do segmento/cidade da empresa do destinatario.
- Termine com uma pergunta de baixo compromisso (ex.: "faz sentido eu te mostrar em 15 minutos?").
- Nunca invente numeros, cases, clientes ou resultados que nao estejam no contexto.
- Nunca prometa preco, prazo ou desconto.
- Nao inclua link de descadastro: o disparo acrescenta o rodape.`;

const LIMITE_ASSUNTO = 70;
const LIMITE_CORPO = 900;

/** Contexto do destinatario, em texto, para o modelo. */
export function contextoDoDestinatario(d: DestinatarioDoLote): string {
  const linhas = [
    `Contato: ${d.full_name?.trim() || "nao informado"}`,
    `Cargo: ${d.cargo?.trim() || "nao informado"}`,
    `Empresa: ${d.empresa?.trim() || "nao informada"}`,
    `Segmento: ${d.segmento?.trim() || "nao informado"}`,
    `Cidade: ${d.cidade?.trim() || "nao informada"}`,
  ];
  if (typeof d.ipc_score === "number" && Number.isFinite(d.ipc_score)) {
    linhas.push(`Score IPC da empresa: ${Math.round(d.ipc_score)} de 100`);
  }
  return linhas.join("\n");
}

/** Mensagem do usuario: contexto do destinatario + base do modelo da biblioteca. */
export function mensagemDoDestinatario(
  d: DestinatarioDoLote,
  base: { subject: string | null; body: string | null },
  tom: Tom,
  instrucoes: string | null,
): string {
  const partes = [
    `Tom desejado: ${tom}.`,
    "",
    "DADOS DO DESTINATARIO:",
    contextoDoDestinatario(d),
    "",
    "MODELO DE PARTIDA (reescreva para este destinatario, mantendo a intencao):",
    `Assunto: ${base.subject?.trim() || "(sem assunto)"}`,
    `Corpo: ${base.body?.trim() || "(sem corpo)"}`,
  ];
  if (instrucoes?.trim()) {
    partes.push("", `INSTRUCOES DO USUARIO: ${instrucoes.trim().slice(0, 500)}`);
  }
  return partes.join("\n");
}

/** Variaveis `{{...}}` do modelo resolvidas com os dados do destinatario. */
export function baseResolvida(
  base: { subject: string | null; body: string | null },
  d: DestinatarioDoLote,
): { subject: string | null; body: string | null } {
  const dados: DadosModelo = {
    full_name: d.full_name,
    email: d.email,
    empresa: d.empresa,
    segmento: d.segmento,
    cidade: d.cidade,
    cargo: d.cargo,
    remetente: null,
  };
  return {
    subject: base.subject ? personalizarModelo(base.subject, dados) : null,
    body: base.body ? personalizarModelo(base.body, dados) : null,
  };
}

function encurtar(texto: string, limite: number): string {
  const limpo = texto.replace(/\s+/g, " ").trim();
  if (limpo.length <= limite) return limpo;
  // Corta na ultima palavra inteira antes do limite: nao entrega palavra pela metade.
  const corte = limpo.slice(0, limite);
  const espaco = corte.lastIndexOf(" ");
  return (espaco > limite * 0.6 ? corte.slice(0, espaco) : corte).trim();
}

/** Remove cercas de markdown e espacos que o modelo costuma devolver junto. */
export function limparRespostaIA(bruto: string): string {
  return bruto
    .replace(/^\s*```[a-z]*\s*/i, "")
    .replace(/\s*```\s*$/i, "")
    .trim();
}

/**
 * Converte a resposta do modelo em `{subject, body}`.
 * Resposta invalida devolve `null` — o chamador trata como falha do destinatario
 * e mantem o passo da sequencia como texto de envio.
 */
export function lerTextoPersonalizado(bruto: unknown): { subject: string; body: string } | null {
  if (typeof bruto !== "string" || bruto.trim() === "") return null;
  let dados: unknown;
  try {
    dados = JSON.parse(limparRespostaIA(bruto));
  } catch {
    return null;
  }
  if (!dados || typeof dados !== "object") return null;
  const { subject, body } = dados as { subject?: unknown; body?: unknown };
  if (typeof subject !== "string" || typeof body !== "string") return null;
  const assunto = encurtar(subject, LIMITE_ASSUNTO);
  const corpo = body.replace(/\r\n/g, "\n").trim().slice(0, LIMITE_CORPO);
  if (!assunto || !corpo) return null;
  return { subject: assunto, body: corpo };
}

/**
 * Texto final que o disparo vai enviar. Personalizado vale apenas para o passo
 * a que foi escrito; nos outros passos a sequencia continua mandando.
 */
export function textoDoEnvio(
  personalizado: { subject: string | null; body: string | null; step: number | null } | null,
  passoAtual: number,
  padrao: { subject: string; body: string },
): { subject: string; body: string; personalizado: boolean } {
  if (!personalizado) return { ...padrao, personalizado: false };
  const passo = personalizado.step ?? 0;
  if (passo !== passoAtual) return { ...padrao, personalizado: false };
  const assunto = (personalizado.subject ?? "").trim() || padrao.subject;
  const corpo = (personalizado.body ?? "").trim() || padrao.body;
  return { subject: assunto, body: corpo, personalizado: true };
}