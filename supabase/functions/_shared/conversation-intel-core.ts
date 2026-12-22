/**
 * Núcleo puro do `conversation-intel` — transcrição de áudio, talk ratio e
 * normalização da análise.
 *
 * O que existia antes: a função só aceitava texto colado e devolvia sentimento,
 * sinais de compra e próximos passos. Faltavam as duas coisas que a matriz
 * promete ("Transcrever calls, summary, sentiment, talk ratio"): transcrever o
 * áudio da ligação e medir quanto cada lado falou. Aqui ficam as regras
 * testáveis sem `Deno.serve` — o `index.ts` só faz I/O.
 */

export interface SegmentoTranscricao {
  speaker: string;
  text: string;
}

export interface TalkRatio {
  /** Percentual de fala atribuído ao vendedor (0-100). */
  vendedor: number;
  /** Percentual de fala atribuído ao cliente (0-100). */
  cliente: number;
}

export interface AnaliseNormalizada {
  sentiment: "positive" | "neutral" | "negative";
  sentiment_score: number;
  buying_signals: string[];
  objections: string[];
  action_items: string[];
  next_steps: string[];
  topics: string[];
  urgency: "high" | "medium" | "low";
  deal_stage_hint: string | null;
  summary: string;
  talk_ratio: TalkRatio | null;
  transcript: SegmentoTranscricao[];
}

/** Limite do inline de áudio do gateway (base64 infla ~33% sobre os bytes). */
export const MAX_AUDIO_BYTES = 15 * 1024 * 1024;
export const MAX_TRANSCRICAO_SEGMENTOS = 400;

/** MIME aceito -> formato que o gateway espera em `input_audio.format`. */
export const FORMATOS_DE_AUDIO: Record<string, string> = {
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/wave": "wav",
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/ogg": "ogg",
  "audio/opus": "ogg",
  "audio/webm": "webm",
  "audio/mp4": "mp4",
  "audio/x-m4a": "mp4",
  "audio/aac": "aac",
  "audio/flac": "flac",
  "audio/x-flac": "flac",
};

export type ValidacaoDeAudio =
  | { ok: true; format: string; bytes: number }
  | { ok: false; erro: string };

/**
 * Estima o tamanho real do áudio a partir do base64 (sem decodificar o buffer
 * inteiro) e recusa formatos/tamanhos que o gateway não aceita. Recusar aqui é
 * melhor do que mandar 20 MB pela rede para receber um 413 do provedor.
 */
export function validarAudio(mime: string | undefined, base64: string | undefined): ValidacaoDeAudio {
  if (!base64 || base64.trim().length === 0) return { ok: false, erro: "audio_base64 vazio" };
  const tipo = (mime ?? "").split(";")[0].trim().toLowerCase();
  const format = FORMATOS_DE_AUDIO[tipo];
  if (!format) {
    return {
      ok: false,
      erro: `audio_mime nao suportado: ${tipo || "(vazio)"}. Use um destes: ${Object.keys(FORMATOS_DE_AUDIO).join(", ")}`,
    };
  }
  const limpo = base64.replace(/\s+/g, "");
  if (!/^[A-Za-z0-9+/=]+$/.test(limpo)) return { ok: false, erro: "audio_base64 invalido (nao e base64)" };
  const padding = limpo.endsWith("==") ? 2 : limpo.endsWith("=") ? 1 : 0;
  const bytes = Math.floor((limpo.length * 3) / 4) - padding;
  if (bytes <= 0) return { ok: false, erro: "audio_base64 invalido (tamanho zero)" };
  if (bytes > MAX_AUDIO_BYTES) {
    return {
      ok: false,
      erro: `audio grande demais: ${(bytes / (1024 * 1024)).toFixed(1)} MB (limite ${MAX_AUDIO_BYTES / (1024 * 1024)} MB)`,
    };
  }
  return { ok: true, format, bytes };
}

export const SYSTEM_PROMPT_TEXTO = `Você é um analista especializado em vendas B2B.
Analise o texto de uma interação de vendas e retorne um JSON com exatamente esta estrutura:

{
  "sentiment": "positive" | "neutral" | "negative",
  "sentiment_score": number entre -1.0 e 1.0,
  "buying_signals": string[],
  "objections": string[],
  "action_items": string[],
  "next_steps": string[],
  "topics": string[],
  "urgency": "high" | "medium" | "low",
  "deal_stage_hint": "prospecting" | "qualification" | "proposal" | "negotiation" | "closing" | "won" | "lost" | null,
  "summary": string (máx 200 chars),
  "talk_ratio": { "vendedor": number, "cliente": number } ou null
}

Para "talk_ratio": só preencha quando o texto permitir separar quem falou (rótulos como "Vendedor:"/"Cliente:", "Eu:"/"Ele:", aspas alternadas). Some 100. Sem essa informação, use null — não invente.
Seja específico e orientado a ação. Retorne APENAS o JSON, sem markdown.`;

export const SYSTEM_PROMPT_AUDIO = `Você é um analista especializado em vendas B2B e transcreve ligações.
Receba o áudio de uma ligação de vendas e retorne um JSON com exatamente esta estrutura:

{
  "transcript": [ { "speaker": "vendedor" | "cliente" | "indefinido", "text": string } ],
  "talk_ratio": { "vendedor": number, "cliente": number },
  "sentiment": "positive" | "neutral" | "negative",
  "sentiment_score": number entre -1.0 e 1.0,
  "buying_signals": string[],
  "objections": string[],
  "action_items": string[],
  "next_steps": string[],
  "topics": string[],
  "urgency": "high" | "medium" | "low",
  "deal_stage_hint": "prospecting" | "qualification" | "proposal" | "negotiation" | "closing" | "won" | "lost" | null,
  "summary": string (máx 200 chars)
}

Regras da transcrição: transcreva literalmente, em português, sem inventar trechos inaudíveis (use "[inaudível]"). Cada segmento é uma fala contínua de um mesmo interlocutor. O papel é "vendedor" para quem conduz a oferta e "cliente" para o outro lado; use "indefinido" quando o áudio não permitir decidir. "talk_ratio" são os percentuais de tempo de fala das duas partes, somando 100.
Seja específico e orientado a ação. Retorne APENAS o JSON, sem markdown.`;

export function systemPrompt(temAudio: boolean): string {
  return temAudio ? SYSTEM_PROMPT_AUDIO : SYSTEM_PROMPT_TEXTO;
}

export interface ContextoDaMensagem {
  textType: string;
  dealTitle?: string | null;
  companyName?: string | null;
  texto?: string | null;
  temAudio: boolean;
}

/** Texto que acompanha o áudio (ou que substitui ele quando não há áudio). */
export function montarTextoDoUsuario(ctx: ContextoDaMensagem): string {
  const cabecalho = [
    `Tipo: ${ctx.textType}`,
    `Deal: ${ctx.dealTitle ?? ""} (${ctx.companyName ?? ""})`,
  ].join("\n");
  const corpo = (ctx.texto ?? "").trim();
  if (ctx.temAudio) {
    const nota = corpo
      ? `\n\nContexto escrito pelo vendedor (não é a transcrição):\n${corpo.substring(0, 2000)}`
      : "\n\nTranscreva e analise o áudio anexado.";
    return `${cabecalho}${nota}`;
  }
  return `${cabecalho}\n\n---\n${corpo.substring(0, 4000)}`;
}

/**
 * Divide um texto já rotulado ("Vendedor: ..."/"Cliente: ...") em segmentos.
 * Serve de fallback quando o provedor não devolve `transcript` e para calcular
 * talk ratio sem depender do LLM.
 */
export function segmentarTextoRotulado(texto: string): SegmentoTranscricao[] {
  const linhas = texto.split(/\r?\n/);
  const segmentos: SegmentoTranscricao[] = [];
  let atual: SegmentoTranscricao | null = null;
  for (const linha of linhas) {
    const m = linha.match(/^\s*(vendedor|cliente|eu|ele|ela|prospect|lead)\s*:\s*(.*)$/i);
    if (m) {
      const bruto = m[1].toLowerCase();
      const speaker = bruto === "vendedor" || bruto === "eu"
        ? "vendedor"
        : bruto === "cliente" || bruto === "ele" || bruto === "ela" || bruto === "prospect" || bruto === "lead"
          ? "cliente"
          : "indefinido";
      atual = { speaker, text: m[2].trim() };
      segmentos.push(atual);
      continue;
    }
    if (atual && linha.trim()) atual.text = `${atual.text} ${linha.trim()}`.trim();
  }
  return segmentos.filter((s) => s.text.length > 0);
}

/**
 * Percentual de fala por interlocutor, medido em caracteres dos segmentos.
 * Devolve `null` quando não há como separar os dois lados — inventar número
 * seria pior do que admitir que a informação não existe.
 */
export function calcularTalkRatio(segmentos: SegmentoTranscricao[]): TalkRatio | null {
  let vendedor = 0;
  let cliente = 0;
  for (const s of segmentos) {
    const peso = s.text.trim().length;
    if (s.speaker === "vendedor") vendedor += peso;
    else if (s.speaker === "cliente") cliente += peso;
  }
  if (vendedor === 0 || cliente === 0) return null;
  return normalizarTalkRatio(vendedor, cliente);
}

/**
 * Converte dois pesos quaisquer em percentuais que somam 100. Arredonda para
 * inteiro e joga a diferença no maior lado, para nunca somar 99 ou 101.
 */
export function normalizarTalkRatio(vendedor: number, cliente: number): TalkRatio | null {
  const v = Number(vendedor);
  const c = Number(cliente);
  if (!Number.isFinite(v) || !Number.isFinite(c) || v < 0 || c < 0) return null;
  const total = v + c;
  if (total <= 0) return null;
  const pv = Math.round((v / total) * 100);
  const pc = 100 - pv;
  return { vendedor: pv, cliente: pc };
}

function listaDeStrings(valor: unknown, limite = 12): string[] {
  if (!Array.isArray(valor)) return [];
  return valor
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim())
    .filter((v) => v.length > 0)
    .slice(0, limite);
}

function normalizarSegmentos(valor: unknown): SegmentoTranscricao[] {
  if (!Array.isArray(valor)) return [];
  const saida: SegmentoTranscricao[] = [];
  for (const item of valor) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const texto = typeof obj.text === "string" ? obj.text.trim() : "";
    if (!texto) continue;
    const bruto = typeof obj.speaker === "string" ? obj.speaker.trim().toLowerCase() : "";
    const speaker = bruto.includes("vended")
      ? "vendedor"
      : bruto.includes("cliente") || bruto.includes("prospect") || bruto.includes("lead")
        ? "cliente"
        : "indefinido";
    saida.push({ speaker, text: texto });
    if (saida.length >= MAX_TRANSCRICAO_SEGMENTOS) break;
  }
  return saida;
}

/**
 * Normaliza o JSON devolvido pelo LLM: o provedor é livre para omitir campos,
 * trocar tipos ou escrever "positivo" em vez de "positive". Nada disso pode
 * quebrar a tela, então aqui tudo vira o contrato esperado.
 */
export function normalizarAnalise(bruto: unknown): AnaliseNormalizada {
  const obj = (bruto && typeof bruto === "object" ? bruto : {}) as Record<string, unknown>;

  const sentimentoBruto = typeof obj.sentiment === "string" ? obj.sentiment.trim().toLowerCase() : "";
  const sentiment: AnaliseNormalizada["sentiment"] =
    sentimentoBruto.startsWith("pos") ? "positive" : sentimentoBruto.startsWith("neg") ? "negative" : "neutral";

  const scoreBruto = Number(obj.sentiment_score);
  const sentiment_score = Number.isFinite(scoreBruto) ? Math.max(-1, Math.min(1, scoreBruto)) : 0;

  const urgenciaBruta = typeof obj.urgency === "string" ? obj.urgency.trim().toLowerCase() : "";
  const urgency: AnaliseNormalizada["urgency"] =
    urgenciaBruta.startsWith("h") || urgenciaBruta.startsWith("alt") ? "high"
      : urgenciaBruta.startsWith("l") || urgenciaBruta.startsWith("baix") ? "low"
        : "medium";

  const estagio = typeof obj.deal_stage_hint === "string" ? obj.deal_stage_hint.trim().toLowerCase() : "";
  const VALIDOS = ["prospecting", "qualification", "proposal", "negotiation", "closing", "won", "lost"];
  const deal_stage_hint = VALIDOS.includes(estagio) ? estagio : null;

  const summary = typeof obj.summary === "string" ? obj.summary.trim().substring(0, 200) : "";

  const transcript = normalizarSegmentos(obj.transcript);

  let talk_ratio: TalkRatio | null = null;
  const tr = obj.talk_ratio;
  if (tr && typeof tr === "object") {
    const t = tr as Record<string, unknown>;
    const v = Number(t.vendedor ?? t.seller ?? t.vendor);
    const c = Number(t.cliente ?? t.client ?? t.customer);
    talk_ratio = normalizarTalkRatio(v, c);
  }
  if (!talk_ratio && transcript.length > 0) talk_ratio = calcularTalkRatio(transcript);

  return {
    sentiment,
    sentiment_score,
    buying_signals: listaDeStrings(obj.buying_signals),
    objections: listaDeStrings(obj.objections),
    action_items: listaDeStrings(obj.action_items),
    next_steps: listaDeStrings(obj.next_steps),
    topics: listaDeStrings(obj.topics),
    urgency,
    deal_stage_hint,
    summary,
    talk_ratio,
    transcript,
  };
}

/** Remove cercas de markdown que alguns provedores colocam em volta do JSON. */
export function extrairJsonDaResposta(bruta: string): unknown {
  const limpo = (bruta ?? "")
    .trim()
    .replace(/^```[a-z]*\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const inicio = limpo.indexOf("{");
  const fim = limpo.lastIndexOf("}");
  const recorte = inicio >= 0 && fim > inicio ? limpo.substring(inicio, fim + 1) : limpo;
  try {
    return JSON.parse(recorte);
  } catch {
    return {};
  }
}

/**
 * Texto legível da transcrição: `Vendedor: fala` por linha. Usado para
 * persistir em `deal_activities.description` e para o resumo no histórico.
 */
export function formatarTranscricao(segmentos: SegmentoTranscricao[], limiteChars = 4000): string {
  const rotulo = (s: string) => (s === "vendedor" ? "Vendedor" : s === "cliente" ? "Cliente" : "Indefinido");
  const linhas = segmentos.map((s) => `${rotulo(s.speaker)}: ${s.text}`);
  const texto = linhas.join("\n");
  return texto.length > limiteChars ? `${texto.substring(0, limiteChars)}\n[...]` : texto;
}
/**
 * Tipo aceito por `deal_activities.type` em producao
 * (CHECK `deal_activities_type_check`: note, call, email, meeting,
 * stage_change, system). `conversation_intel` NAO e aceito — a analise
 * entra como a interacao que a originou e e identificada por
 * `metadata.kind = 'conversation_intel'`.
 */
export function tipoDeAtividade(textType: string | undefined): "note" | "call" | "email" | "meeting" {
  switch ((textType ?? "").toLowerCase()) {
    case "call":
    case "ligacao":
      return "call";
    case "email":
    case "e-mail":
      return "email";
    case "meeting":
    case "reuniao":
      return "meeting";
    default:
      return "note";
  }
}

/** Titulo da atividade (coluna `title` e NOT NULL em producao). */
export function tituloDaAnalise(tipo: string, comAudio: boolean): string {
  const origem = tipo === "call"
    ? (comAudio ? "ligação gravada" : "ligação")
    : tipo === "email"
      ? "e-mail"
      : tipo === "meeting"
        ? "reunião"
        : "nota";
  return `Análise de ${origem} por IA`;
}
