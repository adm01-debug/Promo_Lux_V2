import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  marcarQuemRespondeu,
  montarExecutorDeAcoes,
  type DepsDoExecutorDeAcoes,
} from "../execucao.ts";

type Linha = Record<string, unknown>;

/** Banco em memoria: `campaign_recipients` responde com `lidas`; inserts ficam guardados. */
function banco(lidas: Linha[], erro: string | null = null) {
  const inseridos: Record<string, unknown[]> = {};
  const from = (tabela: string) => {
    const consulta: Record<string, unknown> = {};
    for (const m of ["select", "eq", "not", "gte", "in"])
      consulta[m] = () => consulta;
    consulta.then = (ok: (r: unknown) => unknown) =>
      Promise.resolve({
        data: erro ? null : lidas,
        error: erro ? { message: erro } : null,
      }).then(ok);
    consulta.insert = (linhas: unknown) => {
      (inseridos[tabela] ??= []).push(linhas);
      const r = Promise.resolve({ data: null, error: null });
      return Object.assign(r, {
        select: () => ({
          single: async () => ({ data: { id: "camp1" }, error: null }),
        }),
      });
    };
    return consulta;
  };
  return { supabase: { from }, inseridos };
}

const RUN = "abcdef12-0000-0000-0000-000000000000";
const executor = (
  supabase: unknown,
  contaEmail: unknown = { id: "ct", email: "eu@x.com" },
) =>
  montarExecutorDeAcoes({
    supabase,
    workflowOrgId: "org1",
    userId: "u1",
    workflow: { organization_id: "org1", name: "Cadencia" },
    workflow_id: "w1",
    runId: RUN,
    jwtDoUsuario: "Bearer teste",
    supabaseUrl: "https://projeto.test",
    contaEmail,
    log: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
  } as unknown as DepsDoExecutorDeAcoes);

const envio = (id: string, para: string) => ({
  empresa: { id, name: `Empresa ${id}` },
  acao: {
    tipo: "email" as const,
    para,
    assunto: `Oi ${id}`,
    corpo: `Texto ${id}`,
  },
});

describe("e-mail para todas as empresas do fluxo", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}")),
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("cria um envio so, com o texto de cada empresa", async () => {
    const { supabase, inseridos } = banco([]);
    const r = await executor(supabase).enviarEmailParaTodas([
      envio("1", "a@x.com"),
      envio("2", "b@x.com"),
    ]);
    expect(r).toMatchObject({ enviados: 2, jaContatadas: 0 });
    expect(inseridos.campaigns).toHaveLength(1);
    expect(inseridos.campaign_recipients[0]).toEqual([
      expect.objectContaining({
        organization_id: "org1",
        campaign_id: "camp1",
        company_id: "1",
        email: "a@x.com",
        personalized_subject: "Oi 1",
        personalized_body: "Texto 1",
        personalized_step: 0,
        status: "pending",
      }),
      expect.objectContaining({
        company_id: "2",
        personalized_subject: "Oi 2",
      }),
    ]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("pula quem recebeu da mesma automacao em outro run, mas nao no mesmo", async () => {
    const { supabase, inseridos } = banco([
      { email: "a@x.com", campaigns: { name: "Automacao Cadencia #99999999" } },
      { email: "b@x.com", campaigns: { name: "Automacao Cadencia #abcdef12" } },
      { email: "c@x.com", campaigns: { name: "Automacao Outra #99999999" } },
    ]);
    const r = await executor(supabase).enviarEmailParaTodas([
      envio("1", "a@x.com"),
      envio("2", "b@x.com"),
      envio("3", "c@x.com"),
    ]);
    expect(r).toMatchObject({ enviados: 2, jaContatadas: 1 });
    expect(
      (inseridos.campaign_recipients[0] as Linha[]).map((d) => d.email),
    ).toEqual(["b@x.com", "c@x.com"]);
  });

  it("todas ja abordadas: nao cria envio vazio", async () => {
    const { supabase, inseridos } = banco([
      { email: "a@x.com", campaigns: { name: "Automacao Cadencia #99999999" } },
    ]);
    const r = await executor(supabase).enviarEmailParaTodas([
      envio("1", "a@x.com"),
    ]);
    expect(r).toMatchObject({ enviados: 0, jaContatadas: 1 });
    expect(inseridos).toEqual({});
  });

  it("sem conta conectada ou sem conseguir conferir, nao envia", async () => {
    const semConta = banco([]);
    await expect(
      executor(semConta.supabase, null).enviarEmailParaTodas([
        envio("1", "a@x.com"),
      ]),
    ).rejects.toThrow(/conta de e-mail/);
    const quebrado = banco([], "fora do ar");
    await expect(
      executor(quebrado.supabase).enviarEmailParaTodas([envio("1", "a@x.com")]),
    ).rejects.toThrow(/fora do ar/);
    expect(quebrado.inseridos).toEqual({});
  });
});

describe("quem respondeu ao e-mail do run", () => {
  type Cliente = Parameters<typeof marcarQuemRespondeu>[0];

  it("marca so resposta a envio deste run", async () => {
    const { supabase } = banco([
      { company_id: "1", campaigns: { name: "Automacao Cadencia #abcdef12" } },
      { company_id: "2", campaigns: { name: "Automacao Cadencia #99999999" } },
    ]);
    const r = await marcarQuemRespondeu(
      supabase as unknown as Cliente,
      "org1",
      RUN,
      [{ id: "1" }, { id: "2" }, { id: "3" }],
    );
    expect(r.map((e) => e.respondeu)).toEqual([true, false, false]);
  });

  it("falha na leitura interrompe em vez de insistir com quem respondeu", async () => {
    const { supabase } = banco([], "timeout");
    await expect(
      marcarQuemRespondeu(supabase as unknown as Cliente, "org1", RUN, [
        { id: "1" },
      ]),
    ).rejects.toThrow(/timeout/);
  });
});
