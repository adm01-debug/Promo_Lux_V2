// Leitura de corpo de resposta com teto de bytes (A-029).
//
// Problema que este módulo resolve: `await res.text()` lê o corpo inteiro na
// memória antes de qualquer `slice`. Quem responde é um site de terceiro (a
// detecção de tecnologia e a descoberta de páginas baixam o site do lead) ou o
// endpoint que o cliente cadastrou (webhook, stream de auditoria). Um servidor
// hostil ou quebrado que responde um fluxo sem fim derruba a edge function por
// falta de memória e queima egress até o limite da plataforma — e o `slice(0,
// 2000)` que vem depois não evita nada, porque já leu tudo.
//
// Aqui o corpo é lido em pedaços e a leitura é cancelada ao passar do teto. O
// que já veio é decodificado em modo contínuo (`stream: true`), para não cortar
// caractere de vários bytes no meio.

/** Teto para HTML de site de terceiro: 2 MB cobre home de loja grande. */
export const TETO_HTML_BYTES = 2_000_000;

/**
 * Teto para resposta de endpoint do cliente (webhook, stream de auditoria).
 * Só o começo é guardado no banco (`response_body`, mensagem de erro), então
 * 64 KB é folga sobre o que é de fato usado.
 */
export const TETO_RESPOSTA_BYTES = 64_000;

export interface LeituraComTeto {
  /** O texto lido, até o teto. */
  texto: string;
  /** `true` quando havia mais corpo do que o teto e a leitura foi cortada. */
  truncado: boolean;
  /** Quantos bytes foram de fato lidos. */
  bytes: number;
  /** `true` quando a leitura falhou no meio e `texto` é só um pedaço. */
  falhou: boolean;
}

/**
 * Lê o corpo da resposta até `tetoBytes` e cancela o resto.
 *
 * Não lança quando o corpo falha no meio: devolve o que deu para ler. Quem
 * chama decide o que fazer com `truncado` e `falhou`.
 */
export async function lerTextoComTeto(
  resp: Response,
  tetoBytes: number = TETO_HTML_BYTES,
): Promise<LeituraComTeto> {
  if (tetoBytes <= 0) return { texto: "", truncado: true, bytes: 0, falhou: false };

  const corpo = resp.body;
  // Resposta sem fluxo (204, corpo já consumido, mock simples): cai no caminho
  // antigo, mas ainda com corte no teto.
  if (!corpo) {
    let falhou = false;
    const texto = await resp.text().catch(() => {
      falhou = true;
      return "";
    });
    const bytes = new TextEncoder().encode(texto).length;
    return bytes > tetoBytes
      ? { texto: texto.slice(0, tetoBytes), truncado: true, bytes: tetoBytes, falhou }
      : { texto, truncado: false, bytes, falhou };
  }

  const leitor = corpo.getReader();
  const decodificador = new TextDecoder("utf-8");
  let texto = "";
  let bytes = 0;
  let truncado = false;
  let falhou = false;

  try {
    for (;;) {
      const { done, value } = await leitor.read();
      if (done) break;
      if (!value) continue;
      const falta = tetoBytes - bytes;
      if (value.byteLength >= falta) {
        texto += decodificador.decode(value.subarray(0, falta), { stream: false });
        bytes = tetoBytes;
        truncado = true;
        break;
      }
      texto += decodificador.decode(value, { stream: true });
      bytes += value.byteLength;
    }
    if (!truncado) texto += decodificador.decode();
  } catch {
    // Fluxo cortado no meio: fica o que já veio, marcado como falha.
    falhou = true;
  } finally {
    await leitor.cancel().catch(() => {});
  }

  return { texto, truncado, bytes, falhou };
}
