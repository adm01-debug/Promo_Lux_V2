// Versionamento de contrato (v1/v2) dos webhooks e endpoints públicos.
//
// O que estes testes trancam: compatibilidade retroativa. Enquanto v1 estiver
// na lista de suportadas, cliente que não pede versão nenhuma recebe v1 — e o
// envelope v1 continua com as MESMAS três chaves de sempre. É a única garantia
// que impede uma evolução do contrato de quebrar integração em produção sem
// aviso.
import { describe, expect, it, vi, afterEach } from "vitest";
import {
  CABECALHO_DEPRECIACAO,
  CABECALHO_SUNSET,
  CABECALHO_VERSAO,
  cabecalhosDeVersao,
  envelopeDoEvento,
  PARAM_VERSAO,
  resolverVersao,
  versaoDoWebhook,
  versaoPedida,
  type PoliticaDeVersao,
} from "../contrato-versao.ts";
import { CODIGO_VALIDACAO } from "../contrato.ts";

afterEach(() => vi.restoreAllMocks());
const semLog = () => vi.spyOn(console, "error").mockImplementation(() => {});

/** Política do período de transição: as duas no ar, v1 com data de corte. */
const EM_TRANSICAO: PoliticaDeVersao = {
  suportadas: ["v1", "v2"],
  padrao: "v1",
  descontinuadas: {
    v1: {
      desde: "2026-12-25",
      sunset: "Wed, 01 Jul 2026 00:00:00 GMT",
      substituta: "v2",
      documentacao: "https://exemplo.test/docs/webhooks",
    },
  },
};

/** Política de antes da transição: só v1, nada descontinuado. */
const SO_V1: PoliticaDeVersao = { suportadas: ["v1"], padrao: "v1" };

function req(url: string, headers: Record<string, string> = {}): Request {
  return new Request(url, { method: "POST", headers });
}

describe("versaoPedida", () => {
  it("lê do cabeçalho, com maiúsculas e espaço", () => {
    expect(
      versaoPedida(req("https://x.test/f", { [CABECALHO_VERSAO]: " V2 " })),
    ).toBe("v2");
  });

  it("lê do parâmetro contract_version e do atalho v", () => {
    expect(versaoPedida(req(`https://x.test/f?${PARAM_VERSAO}=v2`))).toBe("v2");
    expect(versaoPedida(req("https://x.test/f?v=v2"))).toBe("v2");
  });

  it("cabeçalho vence o parâmetro", () => {
    expect(
      versaoPedida(req("https://x.test/f?v=v1", { [CABECALHO_VERSAO]: "v2" })),
    ).toBe("v2");
  });

  it("lê do caminho depois do nome da função", () => {
    expect(
      versaoPedida(req("https://x.test/functions/v1/public-api/v2/leads")),
    ).toBe("v2");
  });

  it("NÃO confunde o /v1/ do gateway do Supabase com versão de contrato", () => {
    // Toda edge function vive em /functions/v1/<nome>. Se esse `v1` contasse,
    // todo endpoint ficaria preso em v1 e o cabeçalho nunca seria respeitado.
    expect(
      versaoPedida(req("https://x.test/functions/v1/public-api/leads")),
    ).toBeNull();
    expect(
      versaoPedida(
        req("https://x.test/functions/v1/public-api/v2/x", {
          [CABECALHO_VERSAO]: "v1",
        }),
      ),
    ).toBe("v1");
  });

  it("sem pedido nenhum devolve null", () => {
    expect(versaoPedida(req("https://x.test/f"))).toBeNull();
    expect(
      versaoPedida(req("https://x.test/f", { [CABECALHO_VERSAO]: "  " })),
    ).toBeNull();
  });
});

describe("resolverVersao — compatibilidade retroativa", () => {
  it("cliente que não pede versão continua em v1", () => {
    const r = resolverVersao(req("https://x.test/f"), EM_TRANSICAO);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.versao).toBe("v1");
  });

  it("v1 segue aceita enquanto estiver em suportadas, mesmo descontinuada", () => {
    const r = resolverVersao(
      req("https://x.test/f", { [CABECALHO_VERSAO]: "v1" }),
      EM_TRANSICAO,
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.versao).toBe("v1");
    expect(r.descontinuada).toBe(true);
  });

  it("v1 descontinuada sai com Deprecation, Sunset e Link", () => {
    const r = resolverVersao(req("https://x.test/f"), EM_TRANSICAO);
    if (!r.ok) throw new Error("deveria resolver");
    expect(r.cabecalhos[CABECALHO_DEPRECIACAO]).toBe("2026-12-25");
    expect(r.cabecalhos[CABECALHO_SUNSET]).toBe(
      "Wed, 01 Jul 2026 00:00:00 GMT",
    );
    expect(r.cabecalhos["link"]).toContain('rel="deprecation"');
    expect(r.cabecalhos[CABECALHO_VERSAO]).toBe("v1");
  });

  it("v2 responde sem aviso de descontinuação", () => {
    const r = resolverVersao(
      req("https://x.test/f", { [CABECALHO_VERSAO]: "v2" }),
      EM_TRANSICAO,
    );
    if (!r.ok) throw new Error("deveria resolver");
    expect(r.descontinuada).toBe(false);
    expect(r.cabecalhos).not.toHaveProperty(CABECALHO_DEPRECIACAO);
    expect(r.cabecalhos).not.toHaveProperty(CABECALHO_SUNSET);
  });

  it("versão fora da política vira 422 no formato único, apontando o cabeçalho", async () => {
    semLog();
    const r = resolverVersao(
      req("https://x.test/f", { [CABECALHO_VERSAO]: "v9" }),
      EM_TRANSICAO,
    );
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.resposta.status).toBe(422);
    const corpo = await r.resposta.json();
    expect(corpo.code).toBe(CODIGO_VALIDACAO);
    expect(corpo.fields).toEqual([
      {
        field: CABECALHO_VERSAO,
        code: "valor_nao_aceito",
        message: "Versão de contrato não suportada. Aceitas: v1, v2.",
      },
    ]);
    expect(r.resposta.headers.get(CABECALHO_VERSAO)).toBe("v1");
  });

  it("pedir v2 onde só v1 existe é 422, não 500 nem silêncio", async () => {
    semLog();
    const r = resolverVersao(
      req("https://x.test/f", { [CABECALHO_VERSAO]: "v2" }),
      SO_V1,
    );
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect((await r.resposta.json()).fields[0].message).toContain(
      "Aceitas: v1.",
    );
  });

  it("mantém os cabeçalhos recebidos (CORS) no caminho de sucesso e no de erro", async () => {
    semLog();
    const cors = { "Access-Control-Allow-Origin": "https://app.test" };
    const ok = resolverVersao(req("https://x.test/f"), EM_TRANSICAO, {
      headers: cors,
    });
    if (!ok.ok) throw new Error("deveria resolver");
    expect(ok.cabecalhos["Access-Control-Allow-Origin"]).toBe(
      "https://app.test",
    );
    const erro = resolverVersao(
      req("https://x.test/f", { [CABECALHO_VERSAO]: "v7" }),
      EM_TRANSICAO,
      {
        headers: cors,
      },
    );
    if (erro.ok) throw new Error("deveria reprovar");
    expect(erro.resposta.headers.get("Access-Control-Allow-Origin")).toBe(
      "https://app.test",
    );
  });
});

describe("cabecalhosDeVersao", () => {
  it("sem descontinuação, devolve só a versão", () => {
    expect(cabecalhosDeVersao("v2", EM_TRANSICAO)).toEqual({
      [CABECALHO_VERSAO]: "v2",
    });
  });
  it("sem documentação, não inventa Link", () => {
    const politica: PoliticaDeVersao = {
      suportadas: ["v1", "v2"],
      padrao: "v1",
      descontinuadas: {
        v1: { desde: "2026-12-25", sunset: "x", substituta: "v2" },
      },
    };
    expect(cabecalhosDeVersao("v1", politica)).not.toHaveProperty("link");
  });
});

describe("versaoDoWebhook — saída", () => {
  it.each([
    [undefined, "v1", "cadastro sem a coluna (migration ainda não aplicada)"],
    [null, "v1", "coluna nula"],
    ["", "v1", "coluna vazia"],
    ["v9", "v1", "valor inválido no banco não derruba a entrega"],
    [42, "v1", "tipo errado no banco"],
    ["v2", "v2", "escolha explícita do cliente"],
    [" V2 ", "v2", "com espaço e maiúscula"],
  ])("contract_version=%j → %s (%s)", (valor, esperado) => {
    expect(versaoDoWebhook({ contract_version: valor }, EM_TRANSICAO)).toBe(
      esperado,
    );
  });

  it("cadastro nulo cai no padrão em vez de quebrar", () => {
    expect(versaoDoWebhook(null, EM_TRANSICAO)).toBe("v1");
    expect(versaoDoWebhook(undefined, EM_TRANSICAO)).toBe("v1");
    expect(versaoDoWebhook({}, EM_TRANSICAO)).toBe("v1");
  });
});

describe("envelopeDoEvento", () => {
  const evento = {
    event: "companies.insert",
    data: { id: "1", name: "ACME" },
    timestamp: "2026-01-01T12:00:00.000Z",
    delivery_id: "d-1",
    organization_id: "org-1",
  };

  it("v1 mantém exatamente as três chaves de sempre", () => {
    // Regressão de contrato: acrescentar chave no v1 quebra cliente com schema
    // estrito. A asserção é de IGUALDADE, não de conter.
    expect(envelopeDoEvento("v1", evento)).toEqual({
      event: "companies.insert",
      data: { id: "1", name: "ACME" },
      timestamp: "2026-01-01T12:00:00.000Z",
    });
  });

  it("v1 não vaza delivery_id nem organization_id", () => {
    const corpo = envelopeDoEvento("v1", evento);
    expect(Object.keys(corpo).sort()).toEqual(["data", "event", "timestamp"]);
  });

  it("v2 traz identidade, versão e organização", () => {
    expect(envelopeDoEvento("v2", evento)).toEqual({
      contract_version: "v2",
      id: "d-1",
      type: "companies.insert",
      occurred_at: "2026-01-01T12:00:00.000Z",
      organization_id: "org-1",
      data: { id: "1", name: "ACME" },
    });
  });

  it("v2 sem delivery_id/organização usa null, não omite a chave", () => {
    const corpo = envelopeDoEvento("v2", {
      event: "e",
      data: {},
      timestamp: "t",
    });
    expect(corpo.id).toBeNull();
    expect(corpo.organization_id).toBeNull();
  });

  it("as duas versões carregam o mesmo data, sem transformar o conteúdo", () => {
    const v1 = envelopeDoEvento("v1", evento) as { data: unknown };
    const v2 = envelopeDoEvento("v2", evento) as { data: unknown };
    expect(v1.data).toEqual(v2.data);
  });
});
