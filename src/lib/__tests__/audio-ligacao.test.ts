import { describe, expect, it } from "vitest";
import {
  MAX_AUDIO_BYTES_UI,
  arrayBufferParaBase64,
  lerTalkRatio,
  lerTranscricao,
  validarArquivoDeAudio,
} from "../audio-ligacao";

describe("validacao do arquivo de audio", () => {
  it("aceita mime conhecido", () => {
    const r = validarArquivoDeAudio({ type: "audio/mpeg", size: 1024 });
    expect(r).toEqual({ ok: true, mime: "audio/mpeg" });
  });

  it("deduz o mime pela extensao quando o sistema nao informa", () => {
    const r = validarArquivoDeAudio({ type: "", size: 1024, name: "ligacao.m4a" });
    expect(r).toEqual({ ok: true, mime: "audio/mp4" });
  });

  it("recusa formato desconhecido", () => {
    const r = validarArquivoDeAudio({ type: "video/mp4", size: 1024, name: "video.avi" });
    expect(r.ok).toBe(false);
  });

  it("recusa arquivo vazio", () => {
    expect(validarArquivoDeAudio({ type: "audio/wav", size: 0 }).ok).toBe(false);
  });

  it("recusa acima do limite", () => {
    const r = validarArquivoDeAudio({ type: "audio/wav", size: MAX_AUDIO_BYTES_UI + 1 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erro).toContain("limite");
  });
});

describe("conversao para base64", () => {
  it("converte bytes", () => {
    const bytes = new Uint8Array([104, 105]);
    expect(arrayBufferParaBase64(bytes.buffer)).toBe("aGk=");
  });

  it("converte payload maior que um bloco sem estourar", () => {
    const bytes = new Uint8Array(100_000).fill(65);
    const b64 = arrayBufferParaBase64(bytes.buffer);
    expect(b64.length).toBe(Math.ceil(100_000 / 3) * 4);
  });
});

describe("talk ratio no front", () => {
  it("monta rotulo somando o que veio", () => {
    expect(lerTalkRatio({ vendedor: 62, cliente: 38 })?.rotulo).toBe("Vendedor 62% · Cliente 38%");
  });

  it("ignora formato invalido", () => {
    expect(lerTalkRatio(null)).toBeNull();
    expect(lerTalkRatio({ vendedor: "x", cliente: 1 })).toBeNull();
    expect(lerTalkRatio({ vendedor: 0, cliente: 0 })).toBeNull();
  });
});

describe("transcricao no front", () => {
  it("descarta segmentos sem texto", () => {
    const seg = lerTranscricao([
      { speaker: "vendedor", text: "oi" },
      { speaker: "cliente", text: "   " },
      null,
    ]);
    expect(seg).toEqual([{ speaker: "vendedor", text: "oi" }]);
  });

  it("nao quebra com metadata ausente", () => {
    expect(lerTranscricao(undefined)).toEqual([]);
    expect(lerTranscricao("texto")).toEqual([]);
  });
});