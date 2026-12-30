import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

/**
 * A-052 / E155: o trace_id da busca tem que atravessar gmaps-proxy ->
 * scrape_jobs -> worker. A funcao reusava `crypto.randomUUID()` sempre, jogando
 * fora o `traceparent` que o navegador manda — o log do proxy e o do worker
 * saiam com ids diferentes e a busca nao podia ser seguida ponta a ponta.
 *
 * Guarda estatica: o valor gravado em `scrape_jobs.trace_id` tem que sair do
 * trace da requisicao, com geracao propria so como reserva.
 */
const DIR = join(process.cwd(), "supabase/functions/gmaps-proxy");

describe("gmaps-proxy: trace_id correlacionado", () => {
  const fonte = readFileSync(join(DIR, "index.ts"), "utf8");

  it("importa o leitor de trace da requisicao", () => {
    expect(fonte).toContain("traceIdDaRequisicao");
    expect(fonte).toMatch(/from "\.\.\/_shared\/log-estruturado\.ts"/);
  });

  it("nao gera trace novo ignorando o recebido", () => {
    // O defeito era exatamente `const traceId = crypto.randomUUID();` seco.
    expect(fonte).not.toMatch(/const traceId = crypto\.randomUUID\(\);/);
  });

  it("usa o trace da requisicao e so gera quando falta", () => {
    expect(fonte).toMatch(/traceIdDaRequisicao\(req\)\s*\?\?/);
  });

  it("grava o trace em scrape_jobs", () => {
    expect(fonte).toContain("trace_id: traceId");
  });

  it("nenhuma outra funcao do proxy sobrescreve o trace", () => {
    const outros = readdirSync(DIR).filter((f) => f.endsWith(".ts") && f !== "index.ts");
    const vazando = outros.filter((f) =>
      /const traceId = crypto\.randomUUID\(\)/.test(readFileSync(join(DIR, f), "utf8")),
    );
    expect(vazando).toEqual([]);
  });
});
