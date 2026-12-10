import { describe, expect, it, vi } from "vitest";
import {
  avaliarCondicao,
  duracaoEmMs,
  keywordsComLocal,
  normalizarKeywords,
  executarPassosDeAcao,
  passosDeAcao,
  resolverTemplate,
  type ExecutorDePassos,
} from "../workflow-steps.ts";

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
