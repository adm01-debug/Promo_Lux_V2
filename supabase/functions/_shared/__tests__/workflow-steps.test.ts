import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  avaliarCondicao,
  duracaoEmMs,
  empresasDaRetomada,
  idsEmCurso,
  MAX_DESTINATARIOS_POR_PASSO,
  perguntaQuemRespondeu,
  keywordsComLocal,
  normalizarKeywords,
  executarPassosDeAcao,
  passosDeAcao,
  passoDoRamo,
  resolverTemplate,
  type ExecutorDePassos,
} from "../workflow-steps.ts";
import {
  montarExecutorDeAcoes,
  type DepsDoExecutorDeAcoes,
} from "../../workflow-engine/execucao.ts";

function executorEspiao(): ExecutorDePassos & {
  emails: unknown[];
  webhooks: unknown[];
  notificacoes: unknown[];
} {
  const emails: unknown[] = [],
    webhooks: unknown[] = [],
    notificacoes: unknown[] = [];
  return {
    emails,
    webhooks,
    notificacoes,
    enviarEmail: vi.fn(async (acao) => {
      emails.push(acao);
      return "via-teste";
    }),
    enviarEmailParaTodas: vi.fn(async (envios) => {
      emails.push(...envios.map((e) => e.acao));
      return { enviados: envios.length, jaContatadas: 0, via: "via-teste" };
    }),
    notificar: vi.fn(async (acao) => {
      notificacoes.push(acao);
    }),
    entregarWebhook: vi.fn(async (acao) => {
      webhooks.push(acao);
    }),
    marcarTag: vi.fn(async () => 1),
    esperar: vi.fn(async () => "esperando"),
  };
}

const ctx = () => ({
  empresas: [
    { id: "c1", name: "Padaria Silva", email: "a@b.com", ipc_score: 80 },
  ],
  variaveis: {},
  emailPadrao: null as string | null,
  condicaoFalsa: false,
});

describe("passosDeAcao", () => {
  it("ignora entradas invalidas e nao-array", () => {
    expect(passosDeAcao(undefined)).toEqual([]);
    expect(passosDeAcao([null, "x", { label: "sem tipo" }])).toEqual([]);
  });

  it("traz os passos na ordem declarada", () => {
    const r = passosDeAcao([{ type: "wait" }, { type: "email" }]);
    expect(r.map((p) => p.type)).toEqual(["wait", "email"]);
  });
});

describe("resolverTemplate", () => {
  it("troca variavel da empresa e ignora ausente", () => {
    expect(
      resolverTemplate("Ola {{nome}}, {{nao_existe}}!", { name: "Ana" }, {}),
    ).toBe("Ola Ana, !");
  });

  it("da prioridade a variavel salva por passo anterior", () => {
    expect(
      resolverTemplate("{{dias}}", { dias: "empresa" }, { dias: "3" }),
    ).toBe("3");
  });
});

describe("avaliarCondicao", () => {
  it("condicao sem campo ou sem valor e verdadeira", () => {
    expect(avaliarCondicao({}, null)).toBe(true);
    expect(avaliarCondicao({ field: "ipc_score", value: "" }, null)).toBe(true);
  });

  it("compara numeros com gte e lte", () => {
    expect(
      avaliarCondicao(
        { field: "ipc_score", operator: "gte", value: "70" },
        { ipc_score: 80 },
      ),
    ).toBe(true);
    expect(
      avaliarCondicao(
        { field: "ipc_score", operator: "gte", value: "90" },
        { ipc_score: 80 },
      ),
    ).toBe(false);
    expect(
      avaliarCondicao(
        { field: "ipc_score", operator: "lte", value: "90" },
        { ipc_score: 80 },
      ),
    ).toBe(true);
  });

  it("contains compara texto sem caixa", () => {
    expect(
      avaliarCondicao(
        { field: "sector", operator: "contains", value: "padaria" },
        { sector: "Padaria" },
      ),
    ).toBe(true);
  });
});

describe("normalizarKeywords", () => {
  it("quebra o texto separado por virgula que o editor salva", () => {
    expect(normalizarKeywords("restaurantes, bares")).toEqual([
      "restaurantes",
      "bares",
    ]);
  });

  it("mantem array e descarta vazios", () => {
    expect(normalizarKeywords([" a ", "", "b"])).toEqual(["a", "b"]);
  });

  it("devolve lista vazia para valor ausente", () => {
    expect(normalizarKeywords(undefined)).toEqual([]);
    expect(normalizarKeywords(null)).toEqual([]);
    expect(normalizarKeywords(42)).toEqual([]);
  });
});

describe("keywordsComLocal", () => {
  it("junta o local em cada palavra-chave", () => {
    expect(keywordsComLocal(["restaurantes", "bares"], "Sao Paulo")).toEqual([
      "restaurantes Sao Paulo",
      "bares Sao Paulo",
    ]);
  });

  it("nao duplica quando a palavra-chave ja traz o local", () => {
    expect(keywordsComLocal(["brindes sao paulo"], "Sao Paulo")).toEqual([
      "brindes sao paulo",
    ]);
  });

  it("sem local, devolve a lista intacta", () => {
    expect(keywordsComLocal(["restaurantes"], "")).toEqual(["restaurantes"]);
    expect(keywordsComLocal(["restaurantes"], undefined)).toEqual([
      "restaurantes",
    ]);
    expect(keywordsComLocal(["restaurantes"], 42)).toEqual(["restaurantes"]);
  });
});

describe("duracaoEmMs", () => {
  it("converte horas, dias e semanas", () => {
    expect(duracaoEmMs(2, "hours")).toBe(7_200_000);
    expect(duracaoEmMs(1, "days")).toBe(86_400_000);
    expect(duracaoEmMs(1, "weeks")).toBe(604_800_000);
  });

  it("valor invalido cai para 1", () => {
    expect(duracaoEmMs("abc", "hours")).toBe(3_600_000);
  });
});

describe("executarPassosDeAcao", () => {
  it("executa email, notificacao e webhook na ordem", async () => {
    const exec = executorEspiao();
    const r = await executarPassosDeAcao(
      [
        {
          id: "s1",
          type: "email",
          config: { subject: "Oi {{name}}", body: "Corpo" },
        },
        { id: "s2", type: "notify", config: { message: "Rodou" } },
        {
          id: "s3",
          type: "webhook",
          config: { url: "https://x.test/h", method: "post" },
        },
      ],
      ctx(),
      exec,
    );
    expect(r.map((x) => x.status)).toEqual([
      "completed",
      "completed",
      "completed",
    ]);
    expect(exec.emails).toEqual([
      {
        tipo: "email",
        para: "a@b.com",
        assunto: "Oi Padaria Silva",
        corpo: "Corpo",
      },
    ]);
    expect(exec.notificacoes).toEqual([{ tipo: "notify", mensagem: "Rodou" }]);
    expect(exec.webhooks).toEqual([
      { tipo: "webhook", url: "https://x.test/h", metodo: "POST", corpo: null },
    ]);
  });

  it("condicao falsa interrompe os passos seguintes", async () => {
    const exec = executorEspiao();
    const r = await executarPassosDeAcao(
      [
        {
          id: "c",
          type: "condition",
          config: { field: "ipc_score", operator: "gte", value: "95" },
        },
        { id: "n", type: "notify", config: { message: "nao devia rodar" } },
      ],
      ctx(),
      exec,
    );
    expect(r[0].status).toBe("completed");
    expect(r[1].status).toBe("skipped");
    expect(exec.notificacoes).toEqual([]);
  });

  it("passo que falha nao derruba os seguintes", async () => {
    const exec = executorEspiao();
    (exec.enviarEmail as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error("sem conta"),
    );
    const r = await executarPassosDeAcao(
      [
        { id: "e", type: "email", config: { subject: "s", body: "b" } },
        { id: "n", type: "notify", config: { message: "segue" } },
      ],
      ctx(),
      exec,
    );
    expect(r[0].status).toBe("failed");
    expect(r[0].message).toBe("sem conta");
    expect(r[1].status).toBe("completed");
  });

  it("email sem destinatario nenhum falha com motivo claro", async () => {
    const exec = executorEspiao();
    const semEmail = ctx();
    semEmail.empresas = [{ id: "c1", name: "Sem contato" }];
    const r = await executarPassosDeAcao(
      [{ id: "e", type: "email", config: { subject: "s", body: "b" } }],
      semEmail,
      exec,
    );
    expect(r[0].status).toBe("failed");
    expect(r[0].message).toMatch(/destinat/);
  });

  it("email sem assunto ou corpo configurado falha antes de montar o envio", async () => {
    const exec = executorEspiao();
    const r = await executarPassosDeAcao(
      [{ id: "e", type: "email", config: {} }],
      ctx(),
      exec,
    );
    expect(r[0].status).toBe("failed");
    expect(r[0].message).toBe("Passo de e-mail sem assunto ou corpo configurado");
    expect(exec.emails).toEqual([]);
  });

  it("filtro reduz a lista usada pelos passos seguintes", async () => {
    const exec = executorEspiao();
    const c = ctx();
    c.empresas = [
      { id: "c1", name: "A", email: "a@x.com", ipc_score: 80 },
      { id: "c2", name: "B", email: "b@x.com", ipc_score: 10 },
    ];
    const r = await executarPassosDeAcao(
      [
        {
          id: "f",
          type: "filter",
          config: { field: "ipc_score", operator: "gte", value: "70" },
        },
        { id: "t", type: "tag", config: { tag: "quente" } },
      ],
      c,
      exec,
    );
    expect(r[0].message).toContain("1 de 2");
    expect(
      (exec.marcarTag as ReturnType<typeof vi.fn>).mock.calls[0][1],
    ).toHaveLength(1);
  });

  it("source e action do formato antigo nao viram tipo desconhecido", async () => {
    const r = await executarPassosDeAcao(
      [
        { id: "s1", type: "source" },
        { id: "s4", type: "action" },
      ],
      ctx(),
      executorEspiao(),
    );
    expect(r.map((p) => [p.status, p.message])).toEqual([
      ["skipped", "Etapa do pipeline, executada pelo motor"],
      ["skipped", "Etapa interna do motor"],
    ]);
  });

  // E040 (A-066): `search` e `segment` foram gravados pela tela anterior ao
  // motor e não podem aparecer como "tipo desconhecido" na execução.
  it("search e segment da tela anterior sao etapa interna do motor", async () => {
    const r = await executarPassosDeAcao(
      [
        { id: "s1", type: "search" },
        { id: "s2", type: "segment" },
      ],
      ctx(),
      executorEspiao(),
    );
    expect(r.map((p) => [p.status, p.message])).toEqual([
      ["skipped", "Etapa interna do motor"],
      ["skipped", "Etapa interna do motor"],
    ]);
  });

  it("filtro do modelo t2 mantem so quem tem e-mail ou telefone", async () => {
    const c = {
      ...ctx(),
      empresas: [
        { id: "email", email: "a@b.com", phone: null },
        { id: "fone", email: "", phone: "1133334444" },
        { id: "nenhum", email: "  ", phone: null },
      ],
    };
    const r = await executarPassosDeAcao(
      [
        {
          id: "t2-filtro",
          type: "filter",
          config: { field: "has_contact", operator: "eq", value: "true" },
        },
        { id: "t", type: "tag", config: { tag: "com-contato" } },
      ],
      c,
      {
        ...executorEspiao(),
        marcarTag: vi.fn(async (_acao, empresas) => {
          expect(empresas.map((e) => e.id)).toEqual(["email", "fone"]);
          return empresas.length;
        }),
      },
    );
    expect(r[0].detail).toEqual({ mantidas: 2, descartadas: 1 });
    expect(r[1].status).toBe("completed");
  });

  it("tipo desconhecido e registrado como ignorado, nao quebra", async () => {
    const exec = executorEspiao();
    const r = await executarPassosDeAcao(
      [{ id: "x", type: "teleporte" }],
      ctx(),
      exec,
    );
    expect(r[0].status).toBe("skipped");
  });
});

describe("E5 — espera real entre passos", () => {
  it("pausa o run no passo wait e deixa o resto para a retomada", async () => {
    const exec = executorEspiao();
    const c = ctx();
    const r = await executarPassosDeAcao(
      [
        { id: "e1", type: "email", config: { subject: "Oi", body: "Corpo" } },
        { id: "w", type: "wait", config: { amount: 3, unit: "days" } },
        { id: "e2", type: "email", config: { subject: "De novo", body: "Corpo" } },
      ],
      c,
      exec,
    );

    expect(c.pausadoEm).toMatchObject({ indice: 1, aguardar_ms: 3 * 86_400_000 });
    expect(r[1].detail).toMatchObject({ retomada_agendada: true });
    expect(r[2].status).toBe("skipped");
    expect(r[2].message).toBe("Aguardando retomada agendada");
    // So o primeiro e-mail sai agora: o segundo espera a retomada.
    expect(exec.emails).toHaveLength(1);
  });

  it("o indice da pausa aponta para o passo wait na lista de passos", async () => {
    const exec = executorEspiao();
    const c = ctx();
    const passos = [
      { id: "s", type: "scrape" },
      { id: "e1", type: "email", config: { subject: "a", body: "b" } },
      { id: "w", type: "wait", config: { amount: 2, unit: "hours" } },
      { id: "t", type: "tag", config: { tag: "x" } },
    ];
    await executarPassosDeAcao(passos, c, exec);
    const indice = c.pausadoEm?.indice ?? -1;
    expect(passos[indice].type).toBe("wait");
    // O que o motor persiste como restante comeca depois do wait.
    expect(passos.slice(indice + 1).map((p) => p.id)).toEqual(["t"]);
  });

  it("alcance todas escreve para cada empresa com e-mail, sem repetir endereco", async () => {
    const exec = executorEspiao();
    const c = {
      ...ctx(),
      empresas: [
        { id: "c1", name: "Alfa", email: "a@x.com" },
        { id: "c2", name: "Sem", email: null },
        { id: "c3", name: "Alfa Filial", email: "A@x.com" },
        { id: "c4", name: "Beta", email: "b@x.com" },
      ],
    };
    const passo = {
      type: "email",
      config: { alcance: "todas", subject: "Oi {{empresa}}", body: "Texto {{empresa}}" },
    };
    const [r] = await executarPassosDeAcao([passo], c, exec);
    expect(r).toMatchObject({ status: "completed", message: "E-mail para 2 empresa(s)" });
    expect(exec.emails).toEqual([
      { tipo: "email", para: "a@x.com", assunto: "Oi Alfa", corpo: "Texto Alfa" },
      { tipo: "email", para: "b@x.com", assunto: "Oi Beta", corpo: "Texto Beta" },
    ]);
    expect(exec.enviarEmail).not.toHaveBeenCalled();
  });

  it("sem alcance o passo segue escrevendo so para a primeira", async () => {
    const exec = executorEspiao();
    const c = { ...ctx(), empresas: [{ id: "1", email: "a@x.com" }, { id: "2", email: "b@x.com" }] };
    await executarPassosDeAcao([{ type: "email", config: { subject: "a", body: "b" } }], c, exec);
    expect(exec.emails).toHaveLength(1);
    expect(exec.enviarEmailParaTodas).not.toHaveBeenCalled();
  });

  it("alcance todas nunca cai na propria conta e respeita o teto", async () => {
    const exec = executorEspiao();
    const passo = { type: "email", config: { alcance: "todas", subject: "a", body: "b" } };
    const [vazio] = await executarPassosDeAcao(
      [passo],
      { ...ctx(), empresas: [{ id: "1" }], emailPadrao: "eu@minha.com" },
      exec,
    );
    expect(vazio).toMatchObject({ status: "failed", message: "Nenhuma empresa do fluxo tem e-mail" });
    expect(exec.emails).toEqual([]);

    const muitas = Array.from({ length: MAX_DESTINATARIOS_POR_PASSO + 3 }, (_, i) => ({
      id: String(i),
      email: `e${i}@x.com`,
    }));
    const [cheio] = await executarPassosDeAcao([passo], { ...ctx(), empresas: muitas }, exec);
    expect(exec.emails).toHaveLength(MAX_DESTINATARIOS_POR_PASSO);
    expect(cheio.message).toContain("3 além do teto");
  });

  it("respondeu so e verdadeiro para quem a retomada marcou", () => {
    const nao = { field: "respondeu", operator: "eq", value: "false" };
    expect(avaliarCondicao(nao, { id: "1" })).toBe(true);
    expect(avaliarCondicao(nao, { id: "1", respondeu: true })).toBe(false);
    expect(avaliarCondicao({ ...nao, value: "true" }, { id: "1", respondeu: true })).toBe(true);
    expect(perguntaQuemRespondeu([{ type: "filter", config: nao }])).toBe(true);
    expect(perguntaQuemRespondeu([{ type: "wait" }])).toBe(false);
  });

  it("filtro antes da espera continua valendo na retomada", async () => {
    const empresas = [
      { id: "c1", name: "Fraca", ipc_score: 20 },
      { id: "c2", name: "Boa", ipc_score: 90 },
    ];
    const c = { ...ctx(), empresas };
    const passos = [
      { id: "f", type: "filter", config: { field: "ipc_score", operator: "gte", value: 60 } },
      { id: "w", type: "wait", config: { amount: 1, unit: "days" } },
      { id: "t", type: "tag", config: { tag: "quente" } },
    ];
    await executarPassosDeAcao(passos, c, executorEspiao());
    const results = { em_curso: idsEmCurso(c.empresas) };
    expect(results.em_curso).toEqual(["c2"]);

    const exec = executorEspiao();
    const volta = { ...ctx(), empresas: empresasDaRetomada(empresas, results) };
    await executarPassosDeAcao(passos.slice(2), volta, exec);
    expect(exec.marcarTag).toHaveBeenCalledWith(
      { tipo: "tag", tag: "quente" },
      [empresas[1]],
    );
  });

  it("run pausado antes de em_curso existir volta com todas; filtro que zerou volta vazio", () => {
    const empresas = [{ id: "c1" }, { id: "c2" }];
    expect(empresasDaRetomada(empresas, null)).toEqual(empresas);
    expect(empresasDaRetomada(empresas, { steps: [] })).toEqual(empresas);
    expect(empresasDaRetomada(empresas, { em_curso: [] })).toEqual([]);
  });

  it("wait no ultimo passo nao pausa o run (nada a retomar)", async () => {
    const exec = executorEspiao();
    const c = ctx();
    const r = await executarPassosDeAcao(
      [{ id: "w", type: "wait", config: { amount: 1, unit: "days" } }],
      c,
      exec,
    );
    expect(c.pausadoEm ?? null).toBeNull();
    expect(r[0].status).toBe("completed");
  });

  it("duracao invalida cai em 1 dia em vez de pausar zero", () => {
    expect(duracaoEmMs("abc", "days")).toBe(86_400_000);
    expect(duracaoEmMs(2, "weeks")).toBe(14 * 86_400_000);
  });
});

describe("E4 — ramos (if / else) nos passos", () => {
  it("passo do ramo else roda quando a condicao falha", async () => {
    const exec = executorEspiao();
    const c = ctx();
    const r = await executarPassosDeAcao(
      [
        {
          id: "if",
          type: "condition",
          config: { field: "ipc_score", operator: "gte", value: "95" },
        },
        {
          id: "then",
          type: "tag",
          config: { tag: "quente", ramo: "se_verdadeiro" },
        },
        {
          id: "else",
          type: "notify",
          config: { message: "Frio", ramo: "se_falso" },
        },
      ],
      c,
      exec,
    );
    expect(r[1].status).toBe("skipped");
    expect(r[2].status).toBe("completed");
    expect(exec.notificacoes).toHaveLength(1);
  });

  it("passo sempre roda mesmo com condicao falsa", async () => {
    const exec = executorEspiao();
    const r = await executarPassosDeAcao(
      [
        {
          id: "if",
          type: "condition",
          config: { field: "ipc_score", operator: "gte", value: "95" },
        },
        { id: "log", type: "tag", config: { tag: "auditado", ramo: "sempre" } },
      ],
      ctx(),
      exec,
    );
    expect(r[1].status).toBe("completed");
  });

  it("passo sem ramo continua herdando a condicao (sem regressao)", async () => {
    const exec = executorEspiao();
    const r = await executarPassosDeAcao(
      [
        {
          id: "if",
          type: "condition",
          config: { field: "ipc_score", operator: "gte", value: "95" },
        },
        { id: "t", type: "tag", config: { tag: "x" } },
      ],
      ctx(),
      exec,
    );
    expect(r[1].status).toBe("skipped");
  });

  it("passoDoRamo mapeia os quatro valores", () => {
    expect(passoDoRamo("herdar", false)).toBe(true);
    expect(passoDoRamo("herdar", true)).toBe(false);
    expect(passoDoRamo("sempre", true)).toBe(true);
    expect(passoDoRamo("se_verdadeiro", true)).toBe(false);
    expect(passoDoRamo("se_falso", true)).toBe(true);
    expect(passoDoRamo("se_falso", false)).toBe(false);
  });
});

describe("entregarWebhook real do motor (R08-21)", () => {
  const CADASTRADA = "https://93.184.216.34/gancho";

  /** Cliente simulado: a tabela `webhooks` só casa se todos os filtros baterem. */
  function motor(registro: Record<string, unknown> = {}) {
    const enfileiradas: Record<string, unknown>[] = [];
    const cadastro: Record<string, unknown> = {
      id: "wh1",
      organization_id: "org1",
      url: CADASTRADA,
      deleted_at: null,
      active: true,
      ...registro,
    };
    const supabase = {
      from: (tabela: string) => {
        if (tabela === "webhook_deliveries")
          return {
            insert: async (linha: Record<string, unknown>) => {
              enfileiradas.push(linha);
              return { error: null };
            },
          };
        const filtros: [string, unknown][] = [];
        const filtrar = (coluna: string, valor: unknown) => {
          filtros.push([coluna, valor]);
          return consulta;
        };
        const consulta = {
          select: () => consulta,
          eq: filtrar,
          is: filtrar,
          limit: () => consulta,
          maybeSingle: async () => ({
            data: filtros.every(([c, v]) => cadastro[c] === v) ? cadastro : null,
          }),
        };
        return consulta;
      },
    };
    const exec = montarExecutorDeAcoes({
      supabase,
      workflowOrgId: "org1",
      userId: "u1",
      workflow: { organization_id: "org1" },
      workflow_id: "w1",
      runId: "r1",
      jwtDoUsuario: "Bearer teste",
      supabaseUrl: "https://projeto.test",
      contaEmail: null,
      log: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
    } as unknown as DepsDoExecutorDeAcoes);
    const entregar = (url: string) =>
      exec.entregarWebhook(
        { tipo: "webhook", url, metodo: "POST", corpo: { ok: 1 } },
        null,
      );
    return { entregar, enfileiradas };
  }

  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}")));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("URL cadastrada enfileira a entrega", async () => {
    const { entregar, enfileiradas } = motor();
    await entregar(CADASTRADA);
    expect(enfileiradas).toEqual([
      expect.objectContaining({
        organization_id: "org1",
        user_id: "u1",
        webhook_id: "wh1",
        event: "workflow.step",
        status: "pending",
        attempts: 0,
        next_retry_at: expect.any(String),
        payload: { workflow_id: "w1", run_id: "r1", body: { ok: 1 } },
      }),
    ]);
    // O cron do dispatcher só pega em lote `next_retry_at <= agora`.
    expect(
      Date.parse(enfileiradas[0].next_retry_at as string),
    ).toBeLessThanOrEqual(Date.now());
  });

  it.each([
    ["de outra organização", { organization_id: "org2" }],
    ["na lixeira", { deleted_at: "2026-01-01T00:00:00Z" }],
    ["inativo", { active: false }],
  ])("webhook %s é recusado", async (_caso, registro) => {
    const { entregar, enfileiradas } = motor(registro);
    await expect(entregar(CADASTRADA)).rejects.toThrow("URL não cadastrada");
    expect(enfileiradas).toEqual([]);
  });

  it("URL não cadastrada é recusada", async () => {
    const { entregar, enfileiradas } = motor();
    await expect(entregar("https://93.184.216.34/outro")).rejects.toThrow(
      "URL não cadastrada",
    );
    expect(enfileiradas).toEqual([]);
  });

  it("URL insegura é recusada com o motivo", async () => {
    const { entregar, enfileiradas } = motor();
    await expect(entregar("https://127.0.0.1/gancho")).rejects.toThrow(
      "URL de destino bloqueada (ip_privado_ou_reservado)",
    );
    expect(enfileiradas).toEqual([]);
  });
});
