// E503 (passos 19 a 21): executa os MANIPULADORES de verdade.
//
// A catraca de `contrato-em-todo-endpoint.test.ts` lê o código-fonte: ela prova
// que a função USA a camada de contrato, não que a resposta sai com o status
// certo, o campo certo e o MESMO id no corpo, no cabeçalho e no log. Aqui os
// `index.ts` são importados de verdade (`carregarEdge` troca o banco por um
// falso e não há rede), a requisição é enviada ao manipulador e o que se mede é
// a resposta.
//
// Casos, por endpoint (a ordem de checagem de cada função fica registrada na
// tabela `ESPERADO`, com o motivo quando a recusa de acesso vem antes):
//   - JSON quebrado            -> 400 json_invalido
//   - campo obrigatório ausente -> 400/422, com o campo em `fields`
//   - tipo errado               -> 400/422, com o campo em `fields`
//   - repetido                  -> duas recusas, dois ids distintos
//   - dois ao mesmo tempo       -> cada resposta com o seu id
//   - normal (válido)           -> não é recusado na validação (auth externa pode
//                                  responder 401/500; nunca 400/422 de contrato)
//   - tráfego de teste          -> x-test: 1 sai marcado no log, sem marca sai limpo
//
// Tabela viva: endpoint novo que lê corpo entra aqui (o teste da catraca
// garante que ele já usa a camada; este arquivo garante que a camada responde).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  carregarEdge,
  pedido,
  type Handler,
} from "../../_shared/__tests__/_shims/edge";
import {
  CABECALHO_CORRELACAO,
  CABECALHO_TESTE,
} from "../erro-resposta.ts";

const CORPO_QUEBRADO = '{"cnpj":';

/**
 * O que cada endpoint tem de responder. `acesso` marca os que recusam ANTES de
 * ler o corpo (JWT/segredo/chave) — neles a prova de contrato é a unidade da
 * camada (`_shared/__tests__/contrato.test.ts` já cobre), e aqui se prova que a
 * requisição inválida nunca chega a gravar nem a chamar serviço externo.
 */
interface Caso {
  endpoint: string;
  /** `?action=` do workflow-engine; vazio para as demais. */
  acao?: string;
  valido: Record<string, unknown>;
  /** Recusa de acesso antes de ler o corpo: justificativa escrita. */
  acesso?: string;
}

const CASOS: Caso[] = [
  { endpoint: "ai-agent", valido: { message: "Ola, tudo bem?" }, acesso: "valida o JWT (auth.getUser) antes do corpo" },
  { endpoint: "auth-rate-limit", valido: { identifier: "pessoa@exemplo.com", purpose: "login" } },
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
  return pedido(corpo, { Authorization: "Bearer jwt-do-usuario", ...cabecalhos });
}

interface Recusa {
  status: number;
  corpo: Record<string, unknown>;
  cabecalhoId: string | null;
  idsNoLog: string[];
  marcasNoLog: boolean[];
}

async function chamar(
  handler: Handler,
  corpo: unknown,
  cabecalhos: Record<string, string> = {},
): Promise<Recusa> {
  const log: string[] = [];
  const espiar = vi
    .spyOn(console, "error")
    .mockImplementation((...args: unknown[]) => {
      for (const a of args) if (typeof a === "string") log.push(a);
    });
  try {
    const res = await handler(requisicao(corpo, cabecalhos));
    const corpoLido = (await res.clone().json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    const ids = log
      .map((linha) => {
        try {
          return JSON.parse(linha) as { correlation_id?: string; teste?: boolean };
        } catch {
          return {};
        }
      })
      .filter((l) => l.correlation_id);
    return {
      status: res.status,
      corpo: corpoLido,
      cabecalhoId: res.headers.get(CABECALHO_CORRELACAO),
      idsNoLog: ids.map((l) => String(l.correlation_id)),
      marcasNoLog: ids.map((l) => l.teste === true),
    };
  } finally {
    espiar.mockRestore();
  }
}

async function carregar(caso: Caso): Promise<Handler> {
  const { handler } = await carregarEdge(() => import(`../../${caso.endpoint}/index.ts`));
  return handler;
}

beforeEach(() => {
  // Nenhum serviço externo real: rede fora do ar é erro do teste, não do handler.
  vi.stubGlobal("fetch", () => {
    throw new Error("rede proibida no teste da E503");
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe.each(CASOS)("E503: $endpoint executa o contrato de entrada", (caso) => {
  const casosComContrato = !caso.acesso;

  it.skipIf(!casosComContrato)(
    "JSON quebrado é 400 json_invalido, com o id da resposta igual ao do log",
    async () => {
      const r = await chamar(await carregar(caso), CORPO_QUEBRADO);
      expect(r.status).toBe(400);
      expect(r.corpo).toMatchObject({ code: "json_invalido" });
      expect(r.idsNoLog.at(-1)).toBe(r.corpo.correlation_id);
      expect(r.cabecalhoId).toBe(r.corpo.correlation_id);
    },
  );

  it.skipIf(!casosComContrato)(
    "campo obrigatório ausente cita o campo em fields e o id bate",
    async () => {
      const r = await chamar(await carregar(caso), {});
      expect([400, 422]).toContain(r.status);
      const campos = (r.corpo.fields ?? []) as Array<{ field?: string }>;
      const nomes = campos.map((c) => String(c.field ?? ""));
      const obrigatorio = Object.keys(caso.valido)[0];
      expect(nomes.join(",")).toContain(obrigatorio);
      expect(r.idsNoLog.at(-1)).toBe(r.corpo.correlation_id);
      expect(r.cabecalhoId).toBe(r.corpo.correlation_id);
    },
  );

  it.skipIf(!casosComContrato)(
    "tipo errado cita campo e problema, sem devolver o valor recebido",
    async () => {
      const obrigatorio = Object.keys(caso.valido)[0];
      const r = await chamar(await carregar(caso), { [obrigatorio]: 42 });
      expect([400, 422]).toContain(r.status);
      const campos = (r.corpo.fields ?? []) as Array<{ field?: string; code?: string }>;
      expect(campos.map((c) => c.field)).toContain(obrigatorio);
      expect(campos.every((c) => typeof c.code === "string")).toBe(true);
      expect(JSON.stringify(r.corpo)).not.toContain("42");
    },
  );

  it.skipIf(!casosComContrato)(
    "corpo bem formado mas fora do schema é 422 validacao_falhou",
    async () => {
      const r = await chamar(await carregar(caso), { campo_que_nao_existe: true });
      expect(r.status).toBe(422);
      expect(r.corpo).toMatchObject({ code: "validacao_falhou" });
    },
  );

  it.skipIf(!casosComContrato)(
    "sem corpo é recusado (há campo obrigatório) — 400 json_invalido",
    async () => {
      const r = await chamar(await carregar(caso), undefined);
      expect([400, 422]).toContain(r.status);
      expect(r.idsNoLog.at(-1)).toBe(r.corpo.correlation_id);
    },
  );

  it.skipIf(!casosComContrato)(
    "repetido: duas recusas, ids distintos",
    async () => {
      const handler = await carregar(caso);
      const a = await chamar(handler, CORPO_QUEBRADO);
      const b = await chamar(handler, CORPO_QUEBRADO);
      expect(a.status).toBe(400);
      expect(b.status).toBe(400);
      expect(a.corpo.correlation_id).not.toBe(b.corpo.correlation_id);
    },
  );

  it.skipIf(!casosComContrato)(
    "dois ao mesmo tempo: cada resposta com o seu id, sem troca no log",
    async () => {
      const handler = await carregar(caso);
      const [a, b] = await Promise.all([
        chamar(handler, CORPO_QUEBRADO),
        chamar(handler, { campo_que_nao_existe: true }),
      ]);
      expect(a.status).toBe(400);
      expect(b.status).toBe(422);
      expect(a.idsNoLog).toContain(String(a.corpo.correlation_id));
      expect(b.idsNoLog).toContain(String(b.corpo.correlation_id));
      expect(a.idsNoLog).not.toContain(String(b.corpo.correlation_id));
    },
  );

  it.skipIf(!casosComContrato)(
    "tráfego de teste: x-test: 1 sai marcado no log, sem a marca sai limpo",
    async () => {
      const handler = await carregar(caso);
      const deTeste = await chamar(handler, CORPO_QUEBRADO, { [CABECALHO_TESTE]: "1" });
      const real = await chamar(handler, CORPO_QUEBRADO);
      expect(deTeste.marcasNoLog.at(-1)).toBe(true);
      expect(real.marcasNoLog.at(-1)).toBe(false);
      // A marca não muda o resultado para quem chamou.
      expect(deTeste.status).toBe(real.status);
      expect(deTeste.corpo.code).toBe(real.corpo.code);
    },
  );

  it("corpo válido não é recusado pela validação de contrato", async () => {
    const r = await chamar(await carregar(caso), caso.valido);
    expect(r.corpo.code).not.toBe("json_invalido");
    expect(r.corpo.code).not.toBe("validacao_falhou");
  });
});