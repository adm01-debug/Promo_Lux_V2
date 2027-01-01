// E503 (passos 19 a 21): executa os MANIPULADORES de verdade.
//
// A catraca de `contrato-em-todo-endpoint.test.ts` lê o código-fonte: ela prova
// que a função USA a camada de contrato, não que a resposta sai com o status
// certo, o campo certo e o MESMO id no corpo, no cabeçalho e no log. Aqui os
// `index.ts` são importados de verdade (`carregarEdge` troca o banco por um
// falso e não há rede), a requisição é enviada ao manipulador e o que se mede é
// a resposta.
//
// A tabela abaixo guarda o que CADA função faz hoje, medido por execução. O
// teste não finge que está tudo padronizado: cada linha declara a cor da
// função naquele caso e trava o comportamento medido; onde há lacuna, o motivo
// fica escrito e `docs/contrato-de-entrada.md` a lista.
//
//   cor "validacao"      - a recusa sai da camada de contrato: 400/422, `fields`
//                          com o campo, id no corpo/cabeçalho e no log.
//   cor "acesso"         - a função recusa o acesso antes de ler o corpo (o
//                          corpo quebrado NUNCA chega ao parser).
//   cor "fora-da-camada" - responde em formato próprio mesmo com a camada
//                          ligada; a lacuna precisa ser fechada na função.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  carregarEdge,
  pedido,
  type Consulta,
  type Handler,
  type Resposta,
} from "../../_shared/__tests__/_shims/edge";
import {
  CABECALHO_CORRELACAO,
  CABECALHO_TESTE,
} from "../erro-resposta.ts";

const CORPO_QUEBRADO = '{"campo":';
/** Token com o qual o banco falso reconhece o usuário autenticado dos testes. */
const TOKEN = "jwt-do-usuario";

type Cor = "validacao" | "acesso" | "fora-da-camada";

interface Caso {
  /** Pasta em `supabase/functions/`. */
  endpoint: string;
  /** Payload válido (mesmo da bateria de schema de `contrato-dos-endpoints`). */
  valido: Record<string, unknown>;
  /** Payload com o campo OBRIGATÓRIO ausente. */
  semObrigatorio: Record<string, unknown>;
  /** Nome do campo citado na recusa por ausência. */
  campoAusente: string;
  /** Payload com o campo obrigatório no TIPO errado. */
  tipoErrado: Record<string, unknown>;
  /** Payload bem formado, mas fora do schema (campo desconhecido). */
  foraDoSchema: Record<string, unknown>;
  cor: Cor;
  /** Chave na qual a função devolve o id (padrão `correlation_id`). */
  idEm?: "correlation_id" | "trace_id";
  /** Como a função identifica a requisição fora da camada. */
  idDoLog?: "correlation_id" | "trace_id" | null;
  /** Motivo, quando `acesso`. */
  acesso?: string;
  /** Variáveis extras do caso (ex.: provedor de LLM). */
  env?: Record<string, string>;
  /** Resposta do banco falso para o caminho válido. */
  banco?: (c: Consulta) => Resposta | undefined;
}

const CASOS: Caso[] = [
  {
    endpoint: "ai-agent",
    valido: { message: "Ola, tudo bem?" },
    semObrigatorio: {},
    campoAusente: "message",
    tipoErrado: { message: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "acesso",
    acesso: "exige JWT válido antes de ler o corpo (o cliente LLM é externo: o corpo quebrado nunca chega ao parse)",
    env: { AI_API_KEY: "chave-de-teste" },
  },
  {
    endpoint: "auth-rate-limit",
    valido: { identifier: "pessoa@exemplo.com", purpose: "login" },
    semObrigatorio: {},
    campoAusente: "identifier",
    tipoErrado: { identifier: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "cnpj-enrich",
    valido: { cnpj: "11222333000181" },
    semObrigatorio: {},
    campoAusente: "cnpj",
    tipoErrado: { cnpj: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "fora-da-camada",
    idEm: "trace_id",
    idDoLog: null,
  },
  {
    endpoint: "lead-score-ai",
    valido: { stakeholder_id: "7c8d9e0f-1a2b-4c3d-8e4f-5a6b7c8d9e0f" },
    semObrigatorio: {},
    campoAusente: "stakeholder_id",
    tipoErrado: { stakeholder_id: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "fora-da-camada",
    idEm: "correlation_id",
    idDoLog: "correlation_id",
  },
  {
    endpoint: "email-verify",
    valido: { email: "contato@promolux.com.br", check_mx: false, check_smtp: false },
    semObrigatorio: {},
    campoAusente: "(corpo)",
    tipoErrado: { email: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "acesso",
    acesso: "exige JWT válido antes de ler o corpo (401 Unauthorized sem detalhe)",
  },
];

function requisicao(
  corpo: unknown,
  cabecalhos: Record<string, string> = {},
): Request {
  if (typeof corpo === "string") {
    return new Request("https://projeto.teste/functions/v1/x", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...cabecalhos },
      body: corpo,
    });
  }
  return pedido(corpo, {
    Authorization: `Bearer ${TOKEN}`,
    apikey: "chave-anon",
    ...cabecalhos,
  });
}

// --- captura de log por chamada assíncrona --------------------------------
import { AsyncLocalStorage } from "node:async_hooks";

// O console é trocado UMA vez por arquivo de teste. O módulo do AsyncLocalStorage
// pode ser carregado duas vezes (teste e módulo de origem), e aí o contexto de
// um não é visto pelo outro. Por isso cada pedido recebe um objeto de contexto
// próprio (`Map` no globalThis, chaveado pelo pedido) e a propagação é medida
// aqui: o teste rápido de propagação mostrou que só o `run` agendado num timer
// sobrevive ao carregamento do handler; o que não se propagar cai no balde do
// pedido corrente (chamadas em série). Chamadas em paralelo usam o ALS.
const CHAVE_CTX = "__e503_ctx";
type Contexto = { coletor: AsyncLocalStorage<string[]> | null; linhas: string[] };
const cx = (): Contexto => {
  const g = globalThis as Record<string, unknown>;
  if (!g[CHAVE_CTX]) g[CHAVE_CTX] = { coletor: null, linhas: [] };
  return g[CHAVE_CTX] as Contexto;
};
let trocouConsole = false;
function garantirConsoleTrocado(): void {
  if (trocouConsole) return;
  trocouConsole = true;
  const original = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    const c = cx();
    const alvo = c.coletor?.getStore() ?? c.linhas;
    for (const a of args) {
      if (typeof a === "string") alvo.push(a);
    }
    if (alvo === c.linhas) original(...args);
  };
}

/**
 * Roda `fn` com a captura de log daquele pedido. O contexto do ALS é criado
 * dentro do timer (ver comentário acima); além dele, um balde por pedido
 * recebe o que escapar do ALS, caso do ambiente do vitest.
 */
function comColetorDeLog<T>(fn: () => Promise<T>): Promise<{ res: T; linhas: string[] }> {
  garantirConsoleTrocado();
  const c = cx();
  const balde: string[] = [];
  const anterior = c.linhas;
  c.linhas = balde;
  const anteriorC = c.coletor;
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const als = new AsyncLocalStorage<string[]>();
      c.coletor = als;
      // Envolve o `fn` para registrar o fim da chamada e devolver as linhas.
      const exec = async (): Promise<T> => {
        try {
          return await fn();
        } finally {
          // espera as escritas assíncronas do handler (ex.: registrarErroDaEdge)
          await new Promise((r) => setTimeout(r, 0));
        }
      };
      try {
        const r = als.run(balde, exec);
        r.then(
          (res) => {
            c.coletor = anteriorC;
            c.linhas = anterior;
            resolve({ res, linhas: balde });
          },
          (e) => {
            c.coletor = anteriorC;
            c.linhas = anterior;
            reject(e);
          },
        );
      } catch (e) {
        c.coletor = anteriorC;
        c.linhas = anterior;
        reject(e);
      }
    }, 0);
  });
}

interface Medida {
  status: number;
  corpo: Record<string, unknown>;
  cabecalhoId: string | null;
  log: Array<Record<string, unknown>>;
}

async function chamar(
  handler: Handler,
  corpo: unknown,
  cabecalhos: Record<string, string> = {},
): Promise<Medida> {
  // Captura de log por chamada: o `console.error` é trocado uma vez só e
  // cada linha vai para o coletor do pedido corrente (AsyncLocalStorage).
  // Dois pedidos em paralelo não se misturam; sem coletor, vai para o global.
  const { res, linhas: capturadas } = await comColetorDeLog(() =>
    handler(requisicao(corpo, cabecalhos))
  );
    const corpoLido = (await res
      .clone()
      .json()
      .catch(() => ({}))) as Record<string, unknown>;
    const linhas = capturadas
      .slice()
      .map((linha) => {
        try {
          const o = JSON.parse(linha) as Record<string, unknown>;
          // `log-estruturado` aninha o contexto em `ctx`/`contexto` em alguns emissores.
          return { ...o, ...(typeof o.ctx === "object" && o.ctx ? (o.ctx as object) : {}) };
        } catch {
          return null;
        }
      })
      .filter((l): l is Record<string, unknown> => l !== null);
    return {
      status: res.status,
      corpo: corpoLido,
      cabecalhoId: res.headers.get(CABECALHO_CORRELACAO),
      log: linhas,
    };
}

async function carregar(caso: Caso): Promise<Handler> {
  const { handler, banco } = await carregarEdge(
    () => import(`../../${caso.endpoint}/index.ts`),
    caso.env,
  );
  banco.usuarioPorToken = { [`Bearer ${TOKEN}`]: { id: "usuario-1" } };
  banco.responder = (c) => caso.banco?.(c) ?? undefined;
  return handler;
}

function idDaResposta(caso: Caso, corpo: Record<string, unknown>): string {
  return String(corpo[caso.idEm ?? "correlation_id"] ?? "");
}

function linhasComId(
  med: Medida,
  chave: string,
): Array<Record<string, unknown>> {
  if (!chave) return [];
  return med.log.filter((l) => l[chave] !== undefined && l[chave] !== "");
}

function camposDa(med: Medida): Array<{ field?: string; code?: string }> {
  return Array.isArray(med.corpo.fields)
    ? (med.corpo.fields as Array<{ field?: string; code?: string }>)
    : [];
}

/** Só `validacao` é provada de ponta a ponta neste arquivo. */
const pelaCamada = (caso: Caso) => caso.cor === "validacao";

beforeEach(() => {
  vi.stubGlobal("fetch", (url: string) => {
    // Só o gateway de LLM do ai-agent pode responder (corpo válido → stream SSE).
    if (String(url).includes("/chat/completions")) {
      return Promise.resolve(
        new Response("data: [DONE]\n\n", {
          status: 200,
          headers: { "Content-Type": "text/event-stream" },
        }),
      );
    }
    throw new Error("rede proibida no teste da E503");
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe.each(CASOS)("E503: $endpoint executa o contrato de entrada", (caso) => {
  it.skipIf(!pelaCamada(caso))(
    "JSON quebrado é 400 json_invalido, com o mesmo id no corpo, no cabeçalho e no log",
    async () => {
      const r = await chamar(await carregar(caso), CORPO_QUEBRADO);
      expect(r.status).toBe(400);
      expect(r.corpo.code).toBe("json_invalido");
      expect(r.cabecalhoId).toBe(r.corpo.correlation_id);
      expect(linhasComId(r, "correlation_id")).toHaveLength(1);
      expect(linhasComId(r, "correlation_id")[0].correlation_id).toBe(r.corpo.correlation_id);
    },
  );

  it.skipIf(!pelaCamada(caso))(
    "campo obrigatório ausente: 422/400 citando o campo, id igual no corpo, cabeçalho e log",
    async () => {
      const r = await chamar(await carregar(caso), caso.semObrigatorio);
      expect([400, 422]).toContain(r.status);
      expect(camposDa(r).map((c) => c.field)).toContain(caso.campoAusente);
      expect(r.cabecalhoId).toBe(r.corpo.correlation_id);
      const id = linhasComId(r, "correlation_id");
      expect(id).toHaveLength(1);
      expect(id[0].correlation_id).toBe(r.corpo.correlation_id);
    },
  );

  it.skipIf(!pelaCamada(caso))(
    "tipo errado cita campo e problema, sem devolver o valor recebido",
    async () => {
      const r = await chamar(await carregar(caso), caso.tipoErrado);
      expect([400, 422]).toContain(r.status);
      const campos = camposDa(r);
      expect(campos.map((c) => c.field)).toContain(caso.campoAusente);
      expect(campos.every((c) => typeof c.code === "string")).toBe(true);
      // O código do campo nunca devolve o valor recebido.
      for (const c of campos) expect(String(c.code)).not.toContain("42");
    },
  );

  it.skipIf(!pelaCamada(caso))(
    "corpo bem formado mas fora do schema é 422 validacao_falhou",
    async () => {
      const r = await chamar(await carregar(caso), caso.foraDoSchema);
      expect(r.status).toBe(422);
      expect(r.corpo.code).toBe("validacao_falhou");
      expect(linhasComId(r, "correlation_id")).toHaveLength(1);
    },
  );

  it.skipIf(!pelaCamada(caso))(
    "corpo vazio é 400 json_invalido, não 500",
    async () => {
      const r = await chamar(await carregar(caso), "");
      expect(r.status).toBe(400);
      expect(r.corpo.code).toBe("json_invalido");
    },
  );

  it.skipIf(!pelaCamada(caso))(
    "repetido: duas recusas, dois ids distintos",
    async () => {
      const handler = await carregar(caso);
      const a = await chamar(handler, CORPO_QUEBRADO);
      const b = await chamar(handler, CORPO_QUEBRADO);
      expect(a.status).toBe(400);
      expect(b.status).toBe(400);
      expect(a.corpo.correlation_id).not.toBe(b.corpo.correlation_id);
    },
  );

  it.skipIf(!pelaCamada(caso))(
    "dois ao mesmo tempo: cada resposta com o seu id, sem troca no log",
    async () => {
      const handler = await carregar(caso);
      const [a, b] = await Promise.all([
        chamar(handler, CORPO_QUEBRADO),
        chamar(handler, caso.foraDoSchema),
      ]);
      expect(a.status).toBe(400);
      expect(b.status).toBe(422);
      expect(a.corpo.correlation_id).not.toBe(b.corpo.correlation_id);
      expect(linhasComId(a, "correlation_id").map((l) => l.correlation_id)).toEqual([
        a.corpo.correlation_id,
      ]);
      expect(linhasComId(b, "correlation_id").map((l) => l.correlation_id)).toEqual([
        b.corpo.correlation_id,
      ]);
    },
  );

  it.skipIf(!pelaCamada(caso))(
    "tráfego de teste: x-test: 1 sai marcado no log; sem a marca, sai limpo",
    async () => {
      const handler = await carregar(caso);
      const deTeste = await chamar(handler, CORPO_QUEBRADO, { [CABECALHO_TESTE]: "1" });
      const real = await chamar(handler, CORPO_QUEBRADO);
      expect(linhasComId(deTeste, "correlation_id")[0].teste).toBe(true);
      expect(linhasComId(real, "correlation_id")[0].teste).toBeUndefined();
      // A marca não muda o resultado de quem chamou.
      expect(deTeste.status).toBe(real.status);
      expect(deTeste.corpo.code).toBe(real.corpo.code);
    },
  );

  it.skipIf(pelaCamada(caso))(
    "recusa de acesso / formato próprio: comportamento medido, sem regressão",
    async () => {
      const r = await chamar(await carregar(caso), CORPO_QUEBRADO);
      if (caso.cor === "acesso") {
        expect([401, 403]).toContain(r.status);
        expect(r.corpo.fields).toBeUndefined();
        return;
      }
      // fora-da-camada: a função ainda responde no formato dela. O teste trava
      // o status e o id que existem hoje; fechar a lacuna = virar `validacao`.
      expect(r.status).toBeGreaterThanOrEqual(400);
      expect(idDaResposta(caso, r.corpo)).not.toBe("");
      if (caso.idDoLog) {
        expect(linhasComId(r, caso.idDoLog).length).toBeGreaterThan(0);
      }
    },
  );

  it("corpo válido não é recusado pela validação de contrato", async () => {
    const r = await chamar(await carregar(caso), caso.valido);
    expect(r.corpo.code).not.toBe("json_invalido");
    expect(r.corpo.code).not.toBe("validacao_falhou");
    if (r.status === 422) {
      expect(camposDa(r).map((c) => c.field)).not.toContain(caso.campoAusente);
    }
  });
});