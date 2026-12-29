import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { saveScrapeResults } from "../scrape-results-save.ts";

/**
 * Item 45: a ponte entre a raspagem e `company_reviews` precisa existir no
 * caminho real de gravacao, nao so na funcao de extracao.
 */

type Row = Record<string, unknown>;

function mockClient(reviewError: boolean = false) {
  const upserts: { table: string; onConflict?: string; rows: Row[] }[] = [];
  const inserted: { table: string; row: Row }[] = [];
  let seq = 0;

  const client = {
    from(table: string) {
      return {
        upsert(rows: Row | Row[], opts?: { onConflict?: string }) {
          const list = Array.isArray(rows) ? rows : [rows];
          upserts.push({ table, onConflict: opts?.onConflict, rows: list });
          if (table === "companies") {
            return {
              select: () =>
                Promise.resolve({ data: [{ id: `c${++seq}` }], error: null }),
            };
          }
          return Promise.resolve({
            error: reviewError ? { message: "review insert failed" } : null,
          });
        },
        insert(row: Row) {
          inserted.push({ table, row });
          return Promise.resolve({ error: null });
        },
      };
    },
  };

  return { client: client as unknown as SupabaseClient, upserts, inserted };
}

const LINHA = {
  name: "Padaria A",
  place_id: "p1",
  reviews: [
    { review_id: "r1", rating: 5, text: "otimo", author: { name: "Ana" } },
    { review_id: "r2", rating: 2, text: "demorou", author: { name: "Bia" } },
  ],
};

describe("gravacao da raspagem com reviews", () => {
  it("empresa e resultados seguem gravados e as reviews entram na companhia certa", async () => {
    const mock = mockClient();
    const outcome = await saveScrapeResults(mock.client, {
      organizationId: "org-1",
      userId: "user-1",
      jobId: "job-1",
      rows: [LINHA],
      ipcCriteria: { sectors: ["padaria"] },
    });

    expect(outcome).toEqual({ saved: 1, failed: 0, strategy: "place_id" });

    const reviews = mock.upserts.find((u) => u.table === "company_reviews");
    expect(reviews?.onConflict).toBe("company_id,external_id");
    expect(reviews?.rows).toHaveLength(2);
    expect(reviews?.rows[0]).toMatchObject({
      organization_id: "org-1",
      company_id: "c1",
      external_id: "r1",
      author_name: "Ana",
      rating: 5,
    });
    expect(mock.inserted.map((i) => i.table)).toEqual(["scrape_results"]);
  });

  it("raspagem sem reviews nao toca a tabela", async () => {
    const mock = mockClient();
    await saveScrapeResults(mock.client, {
      organizationId: "org-1",
      userId: "user-1",
      rows: [{ name: "Sem avaliacoes", place_id: "p9" }],
    });
    expect(mock.upserts.some((u) => u.table === "company_reviews")).toBe(false);
  });

  it("falha ao gravar review nao derruba a empresa nem o resultado", async () => {
    const mock = mockClient(true);
    const erros: string[] = [];
    const outcome = await saveScrapeResults(mock.client, {
      organizationId: "org-1",
      userId: "user-1",
      jobId: "job-1",
      rows: [LINHA],
      onRowError: (_e, name) => erros.push(name),
    });

    expect(outcome.saved).toBe(1);
    expect(outcome.failed).toBe(0);
    expect(erros).toEqual(["Padaria A"]);
    expect(mock.inserted.map((i) => i.table)).toEqual(["scrape_results"]);
  });
});
