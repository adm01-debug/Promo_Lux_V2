import { describe, it, expect } from "vitest";
import {
  resolverConfigLlm,
  urlDeSonda,
  LLM_ENDPOINT_PADRAO,
  LLM_MODELO_PADRAO,
} from "../llm-config";

const env = (mapa: Record<string, string> = {}) => (nome: string) => mapa[nome];

describe("resolverConfigLlm", () => {
  it("sem ambiente usa o gateway e o modelo da Lovable", () => {
    const cfg = resolverConfigLlm(env());
    expect(cfg.endpoint).toBe(LLM_ENDPOINT_PADRAO);
    expect(cfg.modelo).toBe(LLM_MODELO_PADRAO);
    expect(cfg.chave).toBeUndefined();
  });

  it("permite modelo local (Ollama) por ambiente", () => {
    const cfg = resolverConfigLlm(
      env({
        AI_BASE_URL: "http://127.0.0.1:11434/v1/chat/completions",
        AI_MODEL: "llama3.1:8b",
      }),
    );
    expect(cfg.endpoint).toBe("http://127.0.0.1:11434/v1/chat/completions");
    expect(cfg.modelo).toBe("llama3.1:8b");
  });

  it("AI_API_KEY tem precedencia sobre LOVABLE_API_KEY", () => {
    const cfg = resolverConfigLlm(env({ AI_API_KEY: "nova", LOVABLE_API_KEY: "antiga" }));
    expect(cfg.chave).toBe("nova");
  });

  it("cai para LOVABLE_API_KEY quando AI_API_KEY nao existe", () => {
    expect(resolverConfigLlm(env({ LOVABLE_API_KEY: "antiga" })).chave).toBe("antiga");
  });

  it("recusa endpoint que nao e http(s)", () => {
    expect(() => resolverConfigLlm(env({ AI_BASE_URL: "ftp://x/chat" }))).toThrow(/AI_BASE_URL/);
  });

  it("ignora valor em branco e volta ao padrao", () => {
    const cfg = resolverConfigLlm(env({ AI_BASE_URL: "   ", AI_MODEL: "  " }));
    expect(cfg.endpoint).toBe(LLM_ENDPOINT_PADRAO);
    expect(cfg.modelo).toBe(LLM_MODELO_PADRAO);
  });
});

describe("urlDeSonda", () => {
  it("usa /health no gateway da Lovable", () => {
    expect(urlDeSonda(LLM_ENDPOINT_PADRAO)).toBe("https://ai.gateway.lovable.dev/health");
  });

  it("sonda a raiz em provedor proprio", () => {
    expect(urlDeSonda("http://127.0.0.1:11434/v1/chat/completions")).toBe("http://127.0.0.1:11434/");
  });
});