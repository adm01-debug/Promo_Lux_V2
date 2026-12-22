import { describe, expect, it } from "vitest";
import {
  MAX_AUDIO_BYTES,
  calcularTalkRatio,
  extrairJsonDaResposta,
  formatarTranscricao,
  montarTextoDoUsuario,
  normalizarAnalise,
  normalizarTalkRatio,
  segmentarTextoRotulado,
  systemPrompt,
  tipoDeAtividade,
  tituloDaAnalise,
  validarAudio,
} from "../conversation-intel-core.ts";

describe("validacao de audio", () => {
  it("aceita wav e calcula os bytes reais", () => {
    const b64 = "A".repeat(4000);
    const r = validarAudio("audio/wav", b64);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.format).toBe("wav");
      expect(r.bytes).toBe(3000);
    }
  });

  it("reconhece mp3 com parametro de codec no mime", () => {
    const r = validarAudio("audio/mpeg; codecs=mp3", "AAAA");
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.format).toBe("mp3");
  });

  it("recusa formato desconhecido listando os aceitos", () => {
    const r = validarAudio("audio/midi", "AAAA");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erro).toContain("nao suportado");
  });

  it("recusa base64 vazio", () => {
    expect(validarAudio("audio/wav", "  ").ok).toBe(false);
  });

  it("recusa base64 com caractere invalido", () => {
    expect(validarAudio("audio/wav", "AB$CD").ok).toBe(false);
  });

  it("recusa audio acima do limite do gateway", () => {
    const b64 = "A".repeat(Math.ceil(((MAX_AUDIO_BYTES + 3) * 4) / 3));
    const r = validarAudio("audio/wav", b64);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erro).toContain("grande demais");
  });
});

describe("segmentacao de texto rotulado", () => {
  it("separa falas e junta continuacao na ultima", () => {
    const seg = segmentarTextoRotulado("Vendedor: bom dia\nCliente: tudo bem\n e voces?\nVendedor: otimo");
    expect(seg).toHaveLength(3);
    expect(seg[0]).toEqual({ speaker: "vendedor", text: "bom dia" });
    expect(seg[1]).toEqual({ speaker: "cliente", text: "tudo bem e voces?" });
    expect(seg[2].speaker).toBe("vendedor");
  });

  it("texto sem rotulo nao gera segmento", () => {
    expect(segmentarTextoRotulado("reuniao corrida, cliente pediu prazo")).toEqual([]);
  });
});

describe("talk ratio", () => {
  it("mede por caracteres dos segmentos", () => {
    const r = calcularTalkRatio([
      { speaker: "vendedor", text: "x".repeat(60) },
      { speaker: "cliente", text: "x".repeat(40) },
    ]);
    expect(r).toEqual({ vendedor: 60, cliente: 40 });
  });

  it("devolve null quando so um lado fala", () => {
    expect(calcularTalkRatio([{ speaker: "vendedor", text: "oi" }])).toBeNull();
  });

  it("arredonda mantendo soma 100", () => {
    expect(normalizarTalkRatio(1, 2)).toEqual({ vendedor: 33, cliente: 67 });
  });

  it("recusa pesos invalidos", () => {
    expect(normalizarTalkRatio(-1, 10)).toBeNull();
    expect(normalizarTalkRatio(0, 0)).toBeNull();
    expect(normalizarTalkRatio(Number.NaN, 10)).toBeNull();
  });
});

describe("normalizacao da analise", () => {
  it("traduz variacoes do provedor e limita o score", () => {
    const a = normalizarAnalise({ sentiment: "Positivo", sentiment_score: 5, urgency: "alta" });
    expect(a.sentiment).toBe("positive");
    expect(a.sentiment_score).toBe(1);
    expect(a.urgency).toBe("high");
  });

  it("normaliza papeis da transcricao e calcula talk ratio", () => {
    const a = normalizarAnalise({
      transcript: [
        { speaker: "Vendedor", text: "x".repeat(30) },
        { speaker: "Prospect", text: "y".repeat(10) },
      ],
    });
    expect(a.transcript.map((s) => s.speaker)).toEqual(["vendedor", "cliente"]);
    expect(a.talk_ratio).toEqual({ vendedor: 75, cliente: 25 });
  });

  it("aceita talk_ratio com chaves em ingles", () => {
    const a = normalizarAnalise({ talk_ratio: { seller: 40, client: 60 } });
    expect(a.talk_ratio).toEqual({ vendedor: 40, cliente: 60 });
  });

  it("nao inventa talk ratio sem transcricao", () => {
    expect(normalizarAnalise({ summary: "ok" }).talk_ratio).toBeNull();
  });

  it("entrega contrato completo quando o provedor devolve lixo", () => {
    const a = normalizarAnalise("nao e json");
    expect(a.sentiment).toBe("neutral");
    expect(a.buying_signals).toEqual([]);
    expect(a.deal_stage_hint).toBeNull();
    expect(a.summary).toBe("");
  });

  it("descarta estagio fora do vocabulario", () => {
    expect(normalizarAnalise({ deal_stage_hint: "negotiating" }).deal_stage_hint).toBeNull();
    expect(normalizarAnalise({ deal_stage_hint: "closing" }).deal_stage_hint).toBe("closing");
  });
});

describe("extracao de json e textos", () => {
  it("remove cerca de markdown", () => {
    expect(extrairJsonDaResposta("```json\n{\"sentiment\":\"positive\"}\n```")).toEqual({ sentiment: "positive" });
  });

  it("recorta prosa em volta do objeto", () => {
    expect(extrairJsonDaResposta("Segue: { \"summary\": \"ok\" } fim")).toEqual({ summary: "ok" });
  });

  it("json invalido vira objeto vazio", () => {
    expect(extrairJsonDaResposta("{quebrado")).toEqual({});
  });

  it("monta a mensagem com e sem audio", () => {
    const sem = montarTextoDoUsuario({ textType: "call", dealTitle: "D1", companyName: "C1", texto: "oi" });
    expect(sem).toContain("Tipo: call");
    expect(sem).toContain("oi");
    const com = montarTextoDoUsuario({ textType: "call", dealTitle: "D1", temAudio: true });
    expect(com).toContain("Transcreva e analise o áudio anexado");
  });

  it("formata transcricao truncando", () => {
    const texto = formatarTranscricao([{ speaker: "vendedor", text: "x".repeat(50) }], 30);
    expect(texto).toBe(`Vendedor: ${"x".repeat(20)}\n[...]`);
  });

  it("escolhe o prompt certo por modalidade", () => {
    expect(systemPrompt(true)).toContain("transcreve");
    expect(systemPrompt(false)).not.toContain("transcreve");
  });
});
describe("gravacao da analise em deal_activities", () => {
  it("so devolve tipos que o CHECK do banco aceita", () => {
    const aceitos = ["note", "call", "email", "meeting", "stage_change", "system"];
    for (const entrada of ["call", "ligacao", "email", "e-mail", "meeting", "reuniao", "note", "message", "", undefined]) {
      expect(aceitos).toContain(tipoDeAtividade(entrada));
    }
    expect(tipoDeAtividade("conversation_intel")).toBe("note");
  });

  it("mapeia a origem da conversa para o tipo da atividade", () => {
    expect(tipoDeAtividade("call")).toBe("call");
    expect(tipoDeAtividade("E-mail")).toBe("email");
    expect(tipoDeAtividade("reuniao")).toBe("meeting");
    expect(tipoDeAtividade("message")).toBe("note");
  });

  it("gera titulo nao vazio em PT-BR (coluna title e NOT NULL)", () => {
    expect(tituloDaAnalise("call", true)).toBe("Análise de ligação gravada por IA");
    expect(tituloDaAnalise("call", false)).toBe("Análise de ligação por IA");
    expect(tituloDaAnalise("email", false)).toBe("Análise de e-mail por IA");
    expect(tituloDaAnalise("meeting", false)).toBe("Análise de reunião por IA");
    expect(tituloDaAnalise("note", false)).toBe("Análise de nota por IA");
    expect(tituloDaAnalise("note", false).length).toBeGreaterThan(0);
  });
});
