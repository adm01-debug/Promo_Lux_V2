/**
 * Utilitários do envio de áudio de ligação para o `conversation-intel`.
 *
 * Ficam fora do componente porque são regras (limite de tamanho, conversão
 * binário→base64 em blocos, rótulo do talk ratio) que precisam de teste e que
 * não dependem de React.
 */

/** Mesmo limite do backend: o gateway só aceita inline até ~15 MB. */
export const MAX_AUDIO_BYTES_UI = 15 * 1024 * 1024;

export const MIMES_DE_AUDIO_ACEITOS = [
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/mpeg",
  "audio/mp3",
  "audio/ogg",
  "audio/opus",
  "audio/webm",
  "audio/mp4",
  "audio/x-m4a",
  "audio/aac",
  "audio/flac",
  "audio/x-flac",
];

export const ACCEPT_DE_AUDIO = MIMES_DE_AUDIO_ACEITOS.join(",");

export type ValidacaoDeArquivo = { ok: true; mime: string } | { ok: false; erro: string };

/**
 * O `input[type=file]` já filtra por `accept`, mas o usuário pode arrastar
 * qualquer coisa e alguns sistemas não informam `type`. Recusar aqui evita
 * enviar 15 MB para receber um 400 do backend.
 */
export function validarArquivoDeAudio(arquivo: { type?: string; size?: number; name?: string }): ValidacaoDeArquivo {
  const tipo = (arquivo.type ?? "").split(";")[0].trim().toLowerCase();
  const extensao = (arquivo.name ?? "").toLowerCase().split(".").pop() ?? "";
  const mime = MIMES_DE_AUDIO_ACEITOS.includes(tipo)
    ? tipo
    : ({ wav: "audio/wav", mp3: "audio/mpeg", ogg: "audio/ogg", opus: "audio/ogg", webm: "audio/webm", m4a: "audio/mp4", mp4: "audio/mp4", aac: "audio/aac", flac: "audio/flac" } as Record<string, string>)[extensao];
  if (!mime) return { ok: false, erro: "Formato de áudio não suportado (use wav, mp3, ogg, webm, m4a, aac ou flac)" };
  const tamanho = Number(arquivo.size ?? 0);
  if (!Number.isFinite(tamanho) || tamanho <= 0) return { ok: false, erro: "Arquivo de áudio vazio" };
  if (tamanho > MAX_AUDIO_BYTES_UI) {
    return {
      ok: false,
      erro: `Áudio de ${(tamanho / (1024 * 1024)).toFixed(1)} MB — o limite é ${MAX_AUDIO_BYTES_UI / (1024 * 1024)} MB`,
    };
  }
  return { ok: true, mime };
}

/**
 * Converte o buffer em base64 sem `String.fromCharCode(...bytes)`: espalhar 15
 * milhões de argumentos estoura a pilha do navegador. Blocos de 32 KB mantêm o
 * pico de memória baixo e a conversão linear.
 */
export function arrayBufferParaBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const BLOCO = 0x8000;
  let binario = "";
  for (let i = 0; i < bytes.length; i += BLOCO) {
    binario += String.fromCharCode(...bytes.subarray(i, i + BLOCO));
  }
  return btoa(binario);
}

export interface TalkRatioComoTexto {
  vendedor: number;
  cliente: number;
  rotulo: string;
}

/** Lê `talk_ratio` de metadata/análise tolerando formato ausente ou inválido. */
export function lerTalkRatio(bruto: unknown): TalkRatioComoTexto | null {
  if (!bruto || typeof bruto !== "object") return null;
  const obj = bruto as Record<string, unknown>;
  const v = Number(obj.vendedor);
  const c = Number(obj.cliente);
  if (!Number.isFinite(v) || !Number.isFinite(c) || v < 0 || c < 0) return null;
  if (v + c <= 0) return null;
  const vendedor = Math.round(v);
  const cliente = Math.round(c);
  return { vendedor, cliente, rotulo: `Vendedor ${vendedor}% · Cliente ${cliente}%` };
}

/** Lê os segmentos de transcrição de metadata, descartando o que não serve. */
export function lerTranscricao(bruto: unknown): { speaker: string; text: string }[] {
  if (!Array.isArray(bruto)) return [];
  return bruto
    .filter((s): s is Record<string, unknown> => !!s && typeof s === "object")
    .map((s) => ({
      speaker: typeof s.speaker === "string" ? s.speaker : "indefinido",
      text: typeof s.text === "string" ? s.text.trim() : "",
    }))
    .filter((s) => s.text.length > 0);
}