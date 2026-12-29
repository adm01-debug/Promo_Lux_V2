// Item 58 (reverificacao 2026-12-05): log estruturado das edges.
import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  logErro,
  logInfo,
  logWarn,
  traceIdDaRequisicao,
} from "../log-estruturado.ts";

const TRACE = "0123456789abcdef0123456789abcdef";

function reqComTraceparent(valor?: string): Request {
  const h = new Headers();
  if (valor) h.set("traceparent", valor);
  return new Request("https://exemplo.supabase.co/functions/v1/x", {
    headers: h,
  });
}

let logs: string[] = [];

beforeEach(() => {
  logs = [];
  for (const nivel of ["info", "warn", "error"] as const) {
    vi.spyOn(console, nivel).mockImplementation((linha: unknown) => {
      logs.push(String(linha));
    });
  }
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("log estruturado das edges", () => {
  it("emite uma unica linha JSON com funcao, nivel, mensagem e horario", () => {
    logErro("minha-edge", "falhou", { error: "timeout" });
    expect(logs).toHaveLength(1);
    const linha = JSON.parse(logs[0]);
    expect(linha.function).toBe("minha-edge");
    expect(linha.level).toBe("error");
    expect(linha.msg).toBe("falhou");
    expect(linha.detail ?? linha.error).toBe("timeout");
    expect(typeof linha.ts).toBe("string");
  });

  it("usa o console do nivel pedido", () => {
    logInfo("e", "i");
    logWarn("e", "w");
    logErro("e", "r");
    expect(logs).toHaveLength(3);
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledTimes(1);
  });

  it("carimba o trace_id do traceparent do front", () => {
    const req = reqComTraceparent(`00-${TRACE}-0011223344556677-01`);
    expect(traceIdDaRequisicao(req)).toBe(TRACE);
    logInfo("e", "com trilha", {}, req);
    expect(JSON.parse(logs[0]).trace_id).toBe(TRACE);
  });

  it("sem traceparent nao inventa id — sai null", () => {
    expect(traceIdDaRequisicao(reqComTraceparent())).toBeNull();
    expect(traceIdDaRequisicao(null)).toBeNull();
    logInfo("e", "sem trilha");
    expect(JSON.parse(logs[0]).trace_id).toBeNull();
  });

  it("traceparent malformado nao derruba a requisicao", () => {
    expect(traceIdDaRequisicao(reqComTraceparent("lixo"))).toBeNull();
  });

  it("extras com referencia circular nao lancam", () => {
    const circular: Record<string, unknown> = {};
    circular.eu = circular;
    expect(() => logErro("e", "circular", circular)).not.toThrow();
    expect(logs.length).toBeGreaterThanOrEqual(1);
  });

  it("campaign-dispatch e email-unsubscribe nao voltaram ao console cru", () => {
    const raiz = resolve(__dirname, "../..");
    for (const edge of ["campaign-dispatch", "email-unsubscribe"]) {
      const fonte = readFileSync(resolve(raiz, edge, "index.ts"), "utf8");
      expect(fonte, edge).not.toMatch(/console\.(error|warn|log)\(/);
      expect(fonte, edge).toContain("log-estruturado.ts");
    }
  });

  it("campaign-dispatch nao grava o e-mail do destinatario na linha de log", () => {
    const fonte = readFileSync(
      resolve(__dirname, "../../campaign-dispatch/index.ts"),
      "utf8",
    );
    expect(fonte).not.toMatch(/logErro\([^)]*r\.email/);
  });
});
