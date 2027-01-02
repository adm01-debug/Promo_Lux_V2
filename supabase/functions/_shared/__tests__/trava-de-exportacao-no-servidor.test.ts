// E090: sem liberação, as funções não devolvem planilha. Executa os handlers.
import { afterEach, describe, expect, it, vi } from "vitest";
import { carregarEdge, AMBIENTE } from "./_shims/edge";

const JOB = "11111111-1111-4111-8111-111111111111";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function chamar(
  edge: "export-scrape-job" | "gmaps-proxy",
  liberadas: string,
) {
  for (const nivel of ["log", "warn", "error", "info"] as const)
    vi.spyOn(console, nivel).mockImplementation(() => {});
  const { handler, banco } = await carregarEdge(
    () =>
      edge === "gmaps-proxy"
        ? import("../../gmaps-proxy/index.ts")
        : import("../../export-scrape-job/index.ts"),
    { TELAS_EXPORTACAO_LIBERADAS: liberadas },
  );
  banco.responder = (c) =>
    c.tabela === "scrape_jobs"
      ? { data: { id: JOB, name: "busca", organization_id: null } }
      : { data: [] };
  const headers = {
    Authorization: "Bearer jwt-do-usuario",
    "Content-Type": "application/json",
  };
  const base = `${AMBIENTE.SUPABASE_URL}/functions/v1/${edge}`;
  const res = await handler(
    edge === "gmaps-proxy"
      ? new Request(`${base}?action=export&id=${JOB}&format=csv`, { headers })
      : new Request(base, {
          method: "POST",
          headers,
          body: JSON.stringify({ job_id: JOB }),
        }),
  );
  const leuResultados = banco.consultas.some(
    (c) => c.tabela === "scrape_results",
  );
  return { res, leuResultados };
}

describe.each(["export-scrape-job", "gmaps-proxy"] as const)(
  "E090: trava de exportação em %s",
  (edge) => {
    it.each(["", "outra-tela"])(
      "com a lista %j recusa sem ler os resultados",
      async (liberadas) => {
        const { res, leuResultados } = await chamar(edge, liberadas);
        expect(res.status).toBe(403);
        expect(await res.text()).toContain("desligada");
        expect(leuResultados).toBe(false);
      },
    );

    it("com a tela liberada entrega o CSV", async () => {
      const tela =
        edge === "gmaps-proxy"
          ? "resultados-do-google-maps"
          : "resultados-de-raspagem";
      const { res } = await chamar(edge, tela);
      expect(res.status).toBe(200);
      expect(res.headers.get("Content-Type")).toContain("text/csv");
    });
  },
);
