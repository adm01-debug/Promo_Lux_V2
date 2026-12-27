import type { Page, Route } from "@playwright/test";

/**
 * R33 — Mocks de rede para o módulo Lusha.
 *
 * Interceptam as chamadas do frontend às edges via `page.route()` — evita
 * consumir créditos Lusha reais, isola o teste de flutuações de rede/RLS
 * e permite injetar cenários adversos (lento, 4xx, 5xx, timeout).
 *
 * Convenções:
 * - Todos os helpers recebem `page` e devolvem um objeto com `count()` que
 *   expõe quantas vezes o mock foi atingido (útil para asserts de retry).
 * - Padrões glob (`**\/functions/v1/...`, sem a barra invertida) cobrem qualquer origem que o cliente
 *   Supabase compile a partir de `VITE_SUPABASE_URL`.
 */

interface MockHandle {
  count: () => number;
}

function jsonResponse(status: number, body: unknown) {
  return {
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  };
}

async function delay(ms: number) {
  if (ms > 0) await new Promise((r) => setTimeout(r, ms));
}

// ─── Sessão logada de mentira ────────────────────────────────────────────
export const E2E_ORG_ID = "00000000-0000-4000-8000-000000000001";

/**
 * A tela do Oráculo não existe no modo demonstração (DEMO_UNSUPPORTED_VIEWS),
 * então o clique real precisa de uma sessão. Semeia uma sessão falsa e responde
 * por TODO o projeto Supabase: nada sai para a rede, mesmo que a URL do CI seja
 * a de produção. Chame antes dos outros mocks — a rota registrada por último
 * tem prioridade.
 */
export async function mockSessaoLogada(page: Page, supabaseUrl: string) {
  const exp = Math.floor(Date.now() / 1000) + 24 * 3600;
  const user = {
    id: "00000000-0000-4000-8000-0000000000aa",
    aud: "authenticated",
    role: "authenticated",
    email: "e2e@exemplo.test",
    app_metadata: {},
    user_metadata: {},
    factors: [],
    created_at: new Date().toISOString(),
  };
  const b64 = (v: unknown) =>
    Buffer.from(JSON.stringify(v)).toString("base64url");
  const session = {
    access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: user.id, role: "authenticated", aal: "aal1", exp })}.ZTJl`,
    refresh_token: "e2e-refresh",
    token_type: "bearer",
    expires_in: 24 * 3600,
    expires_at: exp,
    user,
  };
  const ref = new URL(supabaseUrl).hostname.split(".")[0];
  await page.addInitScript(
    ([key, value]) => {
      localStorage.setItem(key, value);
      // Sem isto o tour de boas-vindas cobre a tela e engole o clique.
      localStorage.setItem("lux-onboarding-done", "true");
      // Idem para o cartão "primeiros passos", que fica por cima do "Buscar".
      localStorage.setItem("lux-checklist-primeiros-passos-dispensado", "true");
    },
    [`sb-${ref}-auth-token`, JSON.stringify(session)] as const,
  );

  await page.routeWebSocket(/\/realtime\/v1\//, () => {});
  await page.route(`${supabaseUrl}/**`, async (route: Route) => {
    const req = route.request();
    const { pathname } = new URL(req.url());
    const um = req.headers()["accept"]?.includes("vnd.pgrst.object");
    const responder = (body: unknown, status = 200) =>
      route.fulfill(jsonResponse(status, body));

    if (pathname === "/auth/v1/user") return responder(user);
    if (pathname.startsWith("/functions/")) {
      return responder({ error: "sem_mock" }, 404);
    }
    if (pathname === "/rest/v1/organization_members") {
      return responder([
        {
          id: "m-1",
          user_id: user.id,
          organization_id: E2E_ORG_ID,
          role: "admin",
          organizations: { id: E2E_ORG_ID, name: "Org E2E", slug: "org-e2e" },
          created_at: user.created_at,
        },
      ]);
    }
    if (
      pathname.startsWith("/rest/v1/rpc/") ||
      !pathname.startsWith("/rest/")
    ) {
      return responder({});
    }
    // Gravações devolvem a linha afetada: a tela confere o que foi salvo.
    if (req.method() !== "GET") {
      return responder(um ? { id: "e2e" } : [{ id: "e2e" }]);
    }
    return responder(um ? { id: "e2e" } : []);
  });
}

// ─── lusha-cookie-health ─────────────────────────────────────────────────
export function mockLushaCookieHealth(page: Page, healthy = true): MockHandle {
  let hits = 0;
  page.route("**/functions/v1/lusha-cookie-health*", async (route: Route) => {
    hits++;
    await route.fulfill(
      jsonResponse(200, {
        status: healthy ? "healthy" : "expired",
        message: healthy ? "" : "Cookie expirado (mock).",
        days_since_update: 0,
        expires_in_days: healthy ? 30 : 0,
      }),
    );
  });
  return { count: () => hits };
}

// ─── lusha-search ────────────────────────────────────────────────────────
interface SearchOkOptions {
  session_id?: string;
  company_resolved?: string;
  total_found?: number;
  departments_searched?: string[];
  departments_skipped?: string[];
  contacts?: Array<Record<string, unknown>>;
  delayMs?: number;
}

export function mockLushaSearchOk(
  page: Page,
  overrides: SearchOkOptions = {},
): MockHandle {
  let hits = 0;
  const body = {
    session_id: overrides.session_id ?? "sess-mock-0001",
    company_resolved: overrides.company_resolved ?? "ACME S.A.",
    total_found: overrides.total_found ?? 2,
    departments_searched: overrides.departments_searched ?? [
      "Vendas",
      "Marketing",
    ],
    departments_skipped: overrides.departments_skipped ?? [],
    contacts: overrides.contacts ?? [
      {
        id: "c-1",
        full_name: "Ana Vendedora",
        job_title: "Head of Sales",
        department_pt: "Vendas",
        linkedin_url: "https://linkedin.com/in/ana",
        enrichment_status: "pending_enrichment",
        created_at: new Date().toISOString(),
        session_id: overrides.session_id ?? "sess-mock-0001",
      },
      {
        id: "c-2",
        full_name: "Bruno Marketing",
        job_title: "CMO",
        department_pt: "Marketing",
        linkedin_url: "https://linkedin.com/in/bruno",
        enrichment_status: "pending_enrichment",
        created_at: new Date().toISOString(),
        session_id: overrides.session_id ?? "sess-mock-0001",
      },
    ],
  };
  page.route("**/functions/v1/lusha-search", async (route: Route) => {
    hits++;
    await delay(overrides.delayMs ?? 0);
    await route.fulfill(jsonResponse(200, body));
  });
  return { count: () => hits };
}

export function mockLushaSearchError(
  page: Page,
  opts: { status: number; delayMs?: number; error?: string } = { status: 500 },
): MockHandle {
  let hits = 0;
  page.route("**/functions/v1/lusha-search", async (route: Route) => {
    hits++;
    await delay(opts.delayMs ?? 0);
    await route.fulfill(
      jsonResponse(opts.status, { error: opts.error ?? `http_${opts.status}` }),
    );
  });
  return { count: () => hits };
}

export function mockLushaSearchTimeout(page: Page): MockHandle {
  let hits = 0;
  page.route("**/functions/v1/lusha-search", async (route: Route) => {
    hits++;
    await route.abort("timedout");
  });
  return { count: () => hits };
}

// ─── lusha-decision-makers (Oracle v2) ───────────────────────────────────
interface DMOkOptions {
  requestId?: string;
  creditsCharged?: number;
  decisionMakers?: Array<Record<string, unknown>>;
  domain?: string;
  delayMs?: number;
}

export function mockLushaDMOk(page: Page, opts: DMOkOptions = {}): MockHandle {
  let hits = 0;
  const dms = opts.decisionMakers ?? [
    {
      id: "dm-1",
      fullName: "Carla Diretora",
      jobTitle: "CEO",
      departments: ["Executive"],
      seniority: "cxo",
      company: "ACME",
      location: "São Paulo",
      linkedin: "https://linkedin.com/in/carla",
      hasEmail: true,
      hasPhone: true,
      emailCredits: 1,
      phoneCredits: 1,
    },
    {
      id: "dm-2",
      fullName: "Diego CTO",
      jobTitle: "CTO",
      departments: ["Engineering"],
      seniority: "cxo",
      company: "ACME",
      location: "São Paulo",
      linkedin: "https://linkedin.com/in/diego",
      hasEmail: true,
      hasPhone: false,
      emailCredits: 1,
      phoneCredits: 0,
    },
  ];
  page.route("**/functions/v1/lusha-decision-makers", async (route: Route) => {
    hits++;
    await delay(opts.delayMs ?? 0);
    await route.fulfill(
      jsonResponse(200, {
        requestId: opts.requestId ?? "req-mock-1",
        creditsCharged: opts.creditsCharged ?? 0,
        totalDecisionMakers: dms.length,
        results: [
          {
            domain: opts.domain ?? "acme.com",
            companyId: "co-1",
            total: dms.length,
            decisionMakers: dms,
          },
        ],
      }),
    );
  });
  return { count: () => hits };
}

// ─── lusha-reveal ────────────────────────────────────────────────────────
interface RevealOptions {
  status?: number;
  /** Sequência de status: primeira chamada usa [0], segunda [1], etc. */
  sequence?: number[];
  delayMs?: number;
  contactId?: string;
}

export function mockLushaReveal(
  page: Page,
  opts: RevealOptions = {},
): MockHandle {
  let hits = 0;
  const okBody = (contactId: string) => ({
    requestId: "req-mock-1",
    creditsCharged: 1,
    totalRevealed: 1,
    totalRequested: 1,
    revealed: [
      {
        contactId,
        emailAddresses: [{ email: `${contactId}@acme.com`, type: "work" }],
        phoneNumbers: [{ number: "+5511999998888", type: "mobile" }],
      },
    ],
  });

  page.route("**/functions/v1/lusha-reveal", async (route: Route) => {
    const idx = hits;
    hits++;
    await delay(opts.delayMs ?? 0);

    const status = opts.sequence
      ? opts.sequence[Math.min(idx, opts.sequence.length - 1)]
      : (opts.status ?? 200);

    // extrai o primeiro contactId do payload para bater a resposta
    let contactId = opts.contactId ?? "dm-1";
    try {
      const body = route.request().postDataJSON() as { contactIds?: string[] };
      if (body?.contactIds?.[0]) contactId = body.contactIds[0];
    } catch {
      /* ignore */
    }

    if (status >= 200 && status < 300) {
      await route.fulfill(jsonResponse(status, okBody(contactId)));
      return;
    }
    await route.fulfill(jsonResponse(status, { error: `http_${status}` }));
  });
  return { count: () => hits };
}

// ─── REST direto: lusha_search_sessions ──────────────────────────────────
export function mockLushaSessions(
  page: Page,
  sessions: Array<Record<string, unknown>>,
): MockHandle {
  let hits = 0;
  page.route("**/rest/v1/lusha_search_sessions*", async (route: Route) => {
    hits++;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: {
        "content-range": `0-${Math.max(sessions.length - 1, 0)}/${sessions.length}`,
      },
      body: JSON.stringify(sessions),
    });
  });
  return { count: () => hits };
}

/** Helper de asserção — falha explícita se um mock nunca foi atingido. */
export function assertMockHit(handle: MockHandle, label: string) {
  if (handle.count() === 0) {
    throw new Error(
      `[lushaMocks] mock '${label}' não foi atingido durante o teste`,
    );
  }
}
