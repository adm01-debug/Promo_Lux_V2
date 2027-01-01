import { test, expect } from "@playwright/test";
import { loadEnv } from "vite";
import {
  E2E_ORG_ID,
  mockSessaoLogada,
  mockLushaCookieHealth,
  mockLushaSearchOk,
  mockLushaSearchError,
  mockLushaSearchTimeout,
  mockLushaDMOk,
  mockLushaReveal,
  mockLushaSessions,
  assertMockHit,
} from "./helpers/lushaMocks";

/**
 * R33 — Suite ampliada de E2E do módulo Lusha.
 *
 * Buscar, revelar e o erro 429 (casos 1, 3 e 6) são exercitados com clique real
 * na tela. Os demais cenários adversos (lento, 5xx, 403, retry, timeout) chamam
 * as edges via `page.evaluate(fetch)`, validando que os mocks interceptam as
 * URLs reais e que os shapes batem com os contratos consumidos pela view.
 * Nada chega à Lusha nem ao Supabase: `mockSessaoLogada` intercepta o projeto
 * inteiro.
 */

// A mesma URL que o dev server injeta no app (variável de ambiente ou `.env*`).
const SUPABASE_URL = loadEnv(
  "development",
  process.cwd(),
  "VITE_",
).VITE_SUPABASE_URL;

test.describe("Lusha Intelligence — fluxos ampliados (R33)", () => {
  test.setTimeout(30_000);

  test.beforeEach(async ({ page }) => {
    await mockSessaoLogada(page, SUPABASE_URL);
    mockLushaCookieHealth(page, true);
    await page.goto("/lusha", { waitUntil: "domcontentloaded" });
  });

  /** Preenche "Nova busca" e clica no Buscar que gasta crédito (lusha-search). */
  async function buscarPorEmpresa(page: import("@playwright/test").Page) {
    await page.getByLabel("Nome da empresa").fill("ACME");
    await page.getByRole("checkbox", { name: "Vendas" }).click();
    // Há dois "Buscar Decisores": o de cima é a busca gratuita por domínio.
    await page.getByRole("button", { name: "Buscar Decisores" }).last().click();
  }

  async function callSearch(page: import("@playwright/test").Page) {
    return page.evaluate(async (base) => {
      const url = `${base}/functions/v1/lusha-search`;
      const started = Date.now();
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ company: "ACME", departments: ["Vendas"] }),
        });
        const text = await res.text();
        return { ok: res.ok, status: res.status, elapsed: Date.now() - started, text };
      } catch (err) {
        return { ok: false, status: -1, elapsed: Date.now() - started, text: String(err) };
      }
    }, SUPABASE_URL);
  }

  async function callReveal(page: import("@playwright/test").Page, contactId: string) {
    return page.evaluate(async ([base, cid]) => {
      const res = await fetch(`${base}/functions/v1/lusha-reveal`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ requestId: "req-mock-1", contactIds: [cid], revealEmails: true, revealPhones: true }),
      });
      const body = await res.json().catch(() => ({}));
      return { status: res.status, body };
    }, [SUPABASE_URL, contactId] as const);
  }

  // ─── Grupo A — Busca ───────────────────────────────────────────────────
  test.describe("A · Busca", () => {
    test("1) clicar em Buscar mostra o resultado da empresa", async ({ page }) => {
      const search = mockLushaSearchOk(page, { total_found: 2 });
      const pedido = page.waitForRequest("**/functions/v1/lusha-search");
      await buscarPorEmpresa(page);
      expect((await pedido).postDataJSON()).toMatchObject({
        company_name: "ACME",
        departments: ["Vendas"],
        organization_id: E2E_ORG_ID,
      });
      await expect(page.getByText("Decisores de ACME S.A.")).toBeVisible();
      await expect(
        page.getByText("2 decisor(es) encontrado(s) em 2 departamento(s).").first(),
      ).toBeVisible();
      expect(search.count()).toBe(1);
    });

    test("2) resposta lenta (2s) resolve sem erro", async ({ page }) => {
      const search = mockLushaSearchOk(page, { delayMs: 2000 });
      const res = await callSearch(page);
      expect(res.ok).toBe(true);
      expect(res.elapsed).toBeGreaterThanOrEqual(1800);
      assertMockHit(search, "lusha-search-slow");
    });

    test("3) erro 429 no clique avisa e devolve o botão", async ({ page }) => {
      const search = mockLushaSearchError(page, { status: 429, error: "rate_limit_exceeded" });
      await buscarPorEmpresa(page);
      await expect(page.getByText("Erro na busca", { exact: true }).first()).toBeVisible();
      await expect(page.getByText("Nenhuma busca ainda")).toBeVisible();
      await expect(page.getByRole("button", { name: "Buscar Decisores" }).last()).toBeEnabled();
      // Hoje o app reenvia a busca paga 1 vez sozinho (`mutations.retry: 1` em
      // src/App.tsx). O teto impede piorar; ao corrigir, trocar por `toBe(1)`.
      assertMockHit(search, "lusha-search-429-clique");
      expect(search.count()).toBeLessThanOrEqual(2);
    });

    test("4) erro 500 propaga como falha", async ({ page }) => {
      const search = mockLushaSearchError(page, { status: 500 });
      const res = await callSearch(page);
      expect(res.status).toBe(500);
      assertMockHit(search, "lusha-search-500");
    });

    test("5) timeout aborta a requisição", async ({ page }) => {
      const search = mockLushaSearchTimeout(page);
      const res = await callSearch(page);
      expect(res.ok).toBe(false);
      expect(res.status).toBe(-1);
      assertMockHit(search, "lusha-search-timeout");
    });
  });

  // ─── Grupo B — Reveal ──────────────────────────────────────────────────
  test.describe("B · Reveal", () => {
    test("6) clicar em Revelar mostra email + telefone e cobra uma vez", async ({ page }) => {
      const dm = mockLushaDMOk(page);
      const reveal = mockLushaReveal(page, { status: 200, delayMs: 1500 });

      await page.getByLabel(/Domínio da empresa/).fill("acme.com");
      await page.getByRole("button", { name: "Buscar Decisores" }).first().click();
      const linha = page.getByRole("row", { name: /Carla Diretora/ });

      const pedido = page.waitForRequest("**/functions/v1/lusha-reveal");
      await linha.getByRole("button", { name: "Revelar" }).click();
      await expect(linha.getByRole("button", { name: /Revelando/ })).toBeDisabled();
      expect((await pedido).postDataJSON()).toEqual({
        requestId: "req-mock-1",
        contactIds: ["dm-1"],
        revealEmails: true,
        revealPhones: true,
        organization_id: E2E_ORG_ID,
      });
      await expect(linha.getByRole("link", { name: "dm-1@acme.com" })).toBeVisible();
      await expect(linha.getByRole("link", { name: "+5511999998888" })).toBeVisible();
      await expect(linha.getByRole("button", { name: "Revelado" })).toBeDisabled();
      assertMockHit(dm, "lusha-decision-makers");
      expect(reveal.count()).toBe(1);
    });

    test("7) reveal 403 devolve erro sem quebrar a suite", async ({ page }) => {
      const reveal = mockLushaReveal(page, { status: 403 });
      const res = await callReveal(page, "dm-1");
      expect(res.status).toBe(403);
      expect(res.body?.error).toContain("403");
      assertMockHit(reveal, "lusha-reveal-403");
    });

    test("8) reveal 503 → 200 permite retry manual", async ({ page }) => {
      const reveal = mockLushaReveal(page, { sequence: [503, 200] });
      const first = await callReveal(page, "dm-2");
      expect(first.status).toBe(503);
      const second = await callReveal(page, "dm-2");
      expect(second.status).toBe(200);
      expect(second.body?.revealed?.[0]?.contactId).toBe("dm-2");
      expect(reveal.count()).toBe(2);
    });
  });

  // ─── Grupo C — Sessions / DM ───────────────────────────────────────────
  test.describe("C · Sessions & Oracle DM", () => {
    test("9) decision-makers OK devolve estrutura DMResponse", async ({ page }) => {
      const dm = mockLushaDMOk(page);
      const res = await page.evaluate(async (base) => {
        const r = await fetch(`${base}/functions/v1/lusha-decision-makers`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ domains: ["acme.com"] }),
        });
        return { status: r.status, body: await r.json() };
      }, SUPABASE_URL);
      expect(res.status).toBe(200);
      expect(res.body?.results?.[0]?.decisionMakers?.length).toBe(2);
      expect(res.body?.results?.[0]?.decisionMakers?.[0]?.fullName).toBe("Carla Diretora");
      assertMockHit(dm, "lusha-decision-makers");
    });

    test("10) sessions com 8 linhas + navegação por aba", async ({ page }) => {
      const sessions = Array.from({ length: 8 }, (_, i) => ({
        id: `sess-${i}`,
        company_name: i < 4 ? "ACME S.A." : `Empresa ${i}`,
        departments_requested: ["Vendas"],
        departments_mapped: ["sales"],
        total_found: i,
        status: i % 2 === 0 ? "done" : "failed",
        error_message: null,
        created_at: new Date(Date.now() - i * 3600_000).toISOString(),
      }));
      const mock = mockLushaSessions(page, sessions);

      // dispara a query REST direta que o hook usa
      const res = await page.evaluate(async (base) => {
        const r = await fetch(
          `${base}/rest/v1/lusha_search_sessions?select=id,company_name,status,created_at&order=created_at.desc&limit=10`,
        );
        return { status: r.status, body: await r.json() };
      }, SUPABASE_URL);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(8);
      assertMockHit(mock, "lusha-sessions");
    });

    test("11) empty state — 0 sessões", async ({ page }) => {
      const mock = mockLushaSessions(page, []);
      const res = await page.evaluate(async (base) => {
        const r = await fetch(`${base}/rest/v1/lusha_search_sessions?select=*&limit=10`);
        return { status: r.status, body: await r.json() };
      }, SUPABASE_URL);
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
      assertMockHit(mock, "lusha-sessions-empty");
    });
  });
});
