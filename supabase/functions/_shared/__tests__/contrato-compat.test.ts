// Compatibilidade retroativa: o mesmo endpoint respondendo nos dois contratos.
//
// O que estes casos protegem: o integrador que já está em produção (extensão de
// navegador instalada, Okta no SCIM, cliente da API pública) continua lendo
// EXATAMENTE o corpo de antes enquanto pedir v1 — e descobre pelo tráfego, nos
// cabeçalhos `Deprecation`/`Sunset`, que precisa migrar. Um teste que só
// olhasse a v2 deixaria passar a quebra silenciosa da v1, que é o risco real.
import { describe, expect, it, vi, afterEach } from "vitest";
import { z } from "zod/v3";

import {
  respostaDeValidacaoCompat,
  respostaJsonInvalidoCompat,
  validarCorpoCompat,
} from "../contrato-compat.ts";
import {
  CABECALHO_DEPRECIACAO,
  CABECALHO_SUNSET,
  CABECALHO_VERSAO,
  type PoliticaDeVersao,
} from "../contrato-versao.ts";
import {
  CODIGO_JSON_INVALIDO,
  CODIGO_VALIDACAO,
  type ErroDeCampo,
  STATUS_VALIDACAO,
} from "../contrato.ts";

/** v1 ainda aceita, já anunciada como descontinuada; v2 é a nova. */
const POLITICA: PoliticaDeVersao = {
  suportadas: ["v1", "v2"],
  padrao: "v1",
  descontinuadas: {
    v1: {
      desde: "2026-12-25",
      sunset: "Wed, 01 Jul 2026 00:00:00 GMT",
      substituta: "v2",
      documentacao: "https://exemplo.test/docs/contrato",
    },
  },
};

const CAMPOS: ErroDeCampo[] = [
  {
    field: "url",
    code: "campo_obrigatorio",
    message: "Campo obrigatório ausente.",
  },
];

/** O corpo que o endpoint respondia antes da unificação, copiado do index.ts. */
const LEGADO = () => ({ status: 400, body: { error: "invalid_body" } });

const Schema = z.object({
  url: z.string().url(),
  nome: z.string().trim().min(1),
});

function pedido(corpo: string, headers: Record<string, string> = {}): Request {
  return new Request("https://projeto.supabase.co/functions/v1/exemplo", {
    method: "POST",
    headers,
    body: corpo,
  });
}

afterEach(() => vi.restoreAllMocks());

describe("respostaDeValidacaoCompat", () => {
  it("v1 responde o status e o corpo antigos, byte a byte", async () => {
    const r = respostaDeValidacaoCompat({
      versao: "v1",
      politica: POLITICA,
      fields: CAMPOS,
      legado: LEGADO,
    });

    expect(r.status).toBe(400);
    expect(await r.json()).toEqual({ error: "invalid_body" });
  });

  it("v1 anuncia a descontinuação e carrega a correlação", () => {
    const r = respostaDeValidacaoCompat({
      versao: "v1",
      politica: POLITICA,
      fields: CAMPOS,
      legado: LEGADO,
    });

    expect(r.headers.get(CABECALHO_VERSAO)).toBe("v1");
    expect(r.headers.get(CABECALHO_DEPRECIACAO)).toBe("2026-12-25");
    expect(r.headers.get(CABECALHO_SUNSET)).toBe(
      "Wed, 01 Jul 2026 00:00:00 GMT",
    );
    expect(r.headers.get("link")).toBe(
      '<https://exemplo.test/docs/contrato>; rel="deprecation"',
    );
    expect(r.headers.get("x-correlation-id")).toMatch(/^[0-9a-f]{8}$/);
  });

  it("v2 responde o formato único, sem cabeçalho de descontinuação", async () => {
    const r = respostaDeValidacaoCompat({
      versao: "v2",
      politica: POLITICA,
      fields: CAMPOS,
      legado: LEGADO,
    });

    expect(r.status).toBe(STATUS_VALIDACAO);
    const corpo = await r.json();
    expect(Object.keys(corpo).sort()).toEqual([
      "code",
      "correlation_id",
      "error",
      "fields",
    ]);
    expect(corpo.code).toBe(CODIGO_VALIDACAO);
    expect(corpo.fields).toEqual(CAMPOS);
    expect(r.headers.get(CABECALHO_VERSAO)).toBe("v2");
    expect(r.headers.get(CABECALHO_DEPRECIACAO)).toBeNull();
  });

  it("preserva os cabeçalhos de CORS nas duas versões", () => {
    const cors = { "Access-Control-Allow-Origin": "https://app.exemplo.test" };
    for (const versao of ["v1", "v2"] as const) {
      const r = respostaDeValidacaoCompat({
        versao,
        politica: POLITICA,
        fields: CAMPOS,
        legado: LEGADO,
        headers: cors,
      });
      expect(r.headers.get("Access-Control-Allow-Origin")).toBe(
        "https://app.exemplo.test",
      );
    }
  });

  it("o log da v1 cita campo:codigo e nunca o valor recebido", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    respostaDeValidacaoCompat({
      versao: "v1",
      politica: POLITICA,
      fields: [
        {
          field: "email",
          code: "formato_invalido",
          message: "Formato inválido.",
        },
      ],
      legado: LEGADO,
      escopo: "exemplo",
    });

    expect(warn).toHaveBeenCalledTimes(1);
    const linha = String(warn.mock.calls[0][0]);
    expect(linha).toContain("email:formato_invalido");
    expect(linha).toContain("(v1)");
    expect(linha).not.toContain("@");
  });

  it("a mensagem antiga pode citar o primeiro campo que falhou", async () => {
    const r = respostaDeValidacaoCompat({
      versao: "v1",
      politica: POLITICA,
      fields: CAMPOS,
      legado: (fields) => ({
        status: 422,
        body: { detail: `campo ${fields[0].field} invalido` },
      }),
    });

    expect(await r.json()).toEqual({ detail: "campo url invalido" });
  });
});

describe("respostaJsonInvalidoCompat", () => {
  it("v2 é 400 json_invalido, não 422", async () => {
    const r = respostaJsonInvalidoCompat({
      versao: "v2",
      politica: POLITICA,
      legado: LEGADO,
    });

    expect(r.status).toBe(400);
    const corpo = await r.json();
    expect(corpo.code).toBe(CODIGO_JSON_INVALIDO);
    expect(corpo.fields).toEqual([]);
    expect(r.headers.get(CABECALHO_VERSAO)).toBe("v2");
  });

  it("v1 mantém o corpo antigo", async () => {
    const r = respostaJsonInvalidoCompat({
      versao: "v1",
      politica: POLITICA,
      legado: LEGADO,
    });

    expect(r.status).toBe(400);
    expect(await r.json()).toEqual({ error: "invalid_body" });
  });
});

describe("validarCorpoCompat", () => {
  const base = { politica: POLITICA, legado: LEGADO, escopo: "exemplo" };

  it("payload válido devolve os dados, sem resposta", async () => {
    const r = await validarCorpoCompat(
      pedido(JSON.stringify({ url: "https://a.test", nome: "Lux" })),
      Schema,
      { ...base, versao: "v2" },
    );

    expect(r.ok).toBe(true);
    if (r.ok) expect(r.dados).toEqual({ url: "https://a.test", nome: "Lux" });
  });

  it("payload inválido na v1 sai no formato antigo", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const r = await validarCorpoCompat(
      pedido(JSON.stringify({ nome: "Lux" })),
      Schema,
      { ...base, versao: "v1" },
    );

    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.resposta.status).toBe(400);
      expect(await r.resposta.json()).toEqual({ error: "invalid_body" });
      expect(r.resposta.headers.get(CABECALHO_SUNSET)).toBeTruthy();
    }
  });

  it("o mesmo payload inválido na v2 sai com a lista de campos", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const r = await validarCorpoCompat(
      pedido(JSON.stringify({ nome: "Lux" })),
      Schema,
      { ...base, versao: "v2" },
    );

    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.resposta.status).toBe(STATUS_VALIDACAO);
      const corpo = await r.resposta.json();
      expect(corpo.fields).toEqual([
        {
          field: "url",
          code: "campo_obrigatorio",
          message: "Campo obrigatório ausente.",
        },
      ]);
    }
  });

  it("JSON ilegível pode ter corpo antigo próprio", async () => {
    const r = await validarCorpoCompat(pedido("{isso nao e json"), Schema, {
      ...base,
      versao: "v1",
      legadoJsonInvalido: () => ({
        status: 400,
        body: { error: "invalid json" },
      }),
    });

    expect(r.ok).toBe(false);
    if (!r.ok)
      expect(await r.resposta.json()).toEqual({ error: "invalid json" });
  });

  it("corpo vazio pode virar objeto vazio quando tudo é opcional", async () => {
    const Opcional = z.object({ pagina: z.number().default(1) });
    const r = await validarCorpoCompat(pedido(""), Opcional, {
      ...base,
      versao: "v2",
      corpoVazioComoObjeto: true,
    });

    expect(r.ok).toBe(true);
    if (r.ok) expect(r.dados).toEqual({ pagina: 1 });
  });

  it("corpo vazio sem essa opção é JSON inválido, não 422", async () => {
    const r = await validarCorpoCompat(pedido(""), Schema, {
      ...base,
      versao: "v2",
    });

    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.resposta.status).toBe(400);
      expect((await r.resposta.json()).code).toBe(CODIGO_JSON_INVALIDO);
    }
  });
});
