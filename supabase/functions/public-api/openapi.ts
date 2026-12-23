// OpenAPI 3.1 da API publica, servido por `GET /public-api/openapi.json`.
//
// Ate 2026-12-07 a unica spec do repositorio era `docs/openapi.ts`, escrita a mao
// e descrevendo `/gmaps-proxy` e `/ai-agent` -- nenhuma das duas e a API publica.
// `public-api` nao expunha spec nenhuma, entao o integrador (Zapier, n8n, cliente
// proprio) so descobria as rotas lendo o codigo.
//
// A lista abaixo segue, rota por rota, o roteamento de `index.ts`: os recursos
// aceitos sao `ALLOWED_TABLES` (`companies`, `deals`, `stakeholders`), alem de
// `me` e `events`. Gravacao exige `Idempotency-Key` opcional e escopo de escrita.
// Mudou rota la, muda aqui: `publicApiSpec.test.ts` compara os dois.

import { ALLOWED_TABLES } from "./index-constants.ts";
import { RELATORIOS } from "./reports.ts";

const apiKeySecurity = [{ ApiKeyAuth: [] }];

const rateLimited = {
  description:
    "Limite de requisicoes da chave excedido. Aguarde o header Retry-After.",
  headers: {
    "Retry-After": { $ref: "#/components/headers/RetryAfter" },
  },
};

const unauthorized = {
  description: "X-API-Key ausente, invalida ou expirada.",
};

const listParameters = [
  {
    name: "limit",
    in: "query",
    schema: { type: "integer", minimum: 1, maximum: 200, default: 50 },
  },
  {
    name: "offset",
    in: "query",
    schema: { type: "integer", minimum: 0, default: 0 },
  },
  { name: "name", in: "query", schema: { type: "string" } },
  { name: "sector", in: "query", schema: { type: "string" } },
];

const listResponse = (description: string) => ({
  description,
  content: {
    "application/json": {
      schema: {
        type: "object",
        properties: {
          data: { type: "array", items: { type: "object" } },
          total: { type: ["integer", "null"] },
          limit: { type: "integer" },
          offset: { type: "integer" },
        },
      },
    },
  },
});

const resourceItem = (name: string) => ({
  get: {
    summary: "Le um registro por id",
    security: apiKeySecurity,
    parameters: [
      {
        name: "id",
        in: "path",
        required: true,
        schema: { type: "string", format: "uuid" },
      },
    ],
    responses: {
      200: listResponse("Registro encontrado."),
      401: unauthorized,
      404: { description: "Registro inexistente ou de outra organizacao." },
      429: rateLimited,
    },
  },
  patch: {
    summary: "Atualiza campos de um registro",
    security: apiKeySecurity,
    parameters: [
      {
        name: "id",
        in: "path",
        required: true,
        schema: { type: "string", format: "uuid" },
      },
      { $ref: "#/components/parameters/IdempotencyKey" },
    ],
    requestBody: {
      required: true,
      content: { "application/json": { schema: { type: "object" } } },
    },
    responses: {
      200: listResponse("Registro atualizado."),
      401: unauthorized,
      403: { description: "A chave nao tem escopo de escrita." },
      429: rateLimited,
    },
  },
  delete: {
    summary: "Remove um registro",
    security: apiKeySecurity,
    parameters: [
      {
        name: "id",
        in: "path",
        required: true,
        schema: { type: "string", format: "uuid" },
      },
      { $ref: "#/components/parameters/IdempotencyKey" },
    ],
    responses: {
      200: { description: "Registro removido." },
      401: unauthorized,
      403: { description: "A chave nao tem escopo de escrita." },
      429: rateLimited,
    },
  },
});

const buildPaths = () => {
  const paths: Record<string, unknown> = {
    "/me": {
      get: {
        summary: "Dados da chave de API e da organizacao",
        security: apiKeySecurity,
        responses: {
          200: listResponse("Identidade da chave."),
          401: unauthorized,
          429: rateLimited,
        },
      },
    },
    "/events": {
      get: {
        summary: "Eventos recentes (gatilho de polling para Zapier e n8n)",
        security: apiKeySecurity,
        parameters: [
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", minimum: 1, maximum: 100, default: 25 },
          },
          {
            name: "after",
            in: "query",
            description: "Cursor: devolve eventos posteriores a este id.",
            schema: { type: "string", format: "uuid" },
          },
          {
            name: "table",
            in: "query",
            schema: { type: "string", enum: [...ALLOWED_TABLES] },
          },
          {
            name: "action",
            in: "query",
            schema: { type: "string", enum: ["insert", "update", "delete"] },
          },
        ],
        responses: {
          200: listResponse("Eventos na janela pedida."),
          401: unauthorized,
          429: rateLimited,
        },
      },
    },
    // Gap G5: o que Zapier, Make e n8n leem para montar o trigger de polling,
    // o REST Hook e o "test trigger". A rota termina em `zapier` de proposito:
    // e' assim que o Zapier reconhece um trigger de polling por item.
    "/events/zapier": {
      get: {
        summary: "Trigger de polling (um item por evento)",
        description:
          "Devolve os eventos da organizacao em ordem CRESCENTE, um objeto por evento. " +
          "O cursor vai no header `X-Next-Cursor`; mande-o de volta em `after`.",
        security: apiKeySecurity,
        parameters: [
          {
            name: "after",
            in: "query",
            description:
              "Cursor devolvido em X-Next-Cursor (ou o `id` do ultimo evento).",
            schema: { type: "string" },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", minimum: 1, maximum: 100, default: 25 },
          },
          {
            name: "table",
            in: "query",
            schema: { type: "string", enum: [...ALLOWED_TABLES] },
          },
          {
            name: "action",
            in: "query",
            schema: { type: "string", enum: ["insert", "update", "delete"] },
          },
        ],
        responses: {
          200: {
            description: "Eventos em ordem crescente.",
            headers: {
              "X-Next-Cursor": { schema: { type: "string" } },
            },
            content: {
              "application/json": {
                schema: { type: "array", items: { type: "object" } },
              },
            },
          },
          401: unauthorized,
          429: rateLimited,
        },
      },
    },
    "/events/subscriptions": {
      post: {
        summary: "Assina um REST Hook (Zapier/Make/n8n subscribe)",
        security: apiKeySecurity,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["url"],
                properties: {
                  url: { type: "string", format: "uri" },
                  table: { type: "string", enum: [...ALLOWED_TABLES] },
                  action: {
                    type: "string",
                    enum: ["insert", "update", "delete"],
                  },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "Assinatura criada ou reativada." },
          400: {
            description:
              "URL ausente, longa demais ou apontando para rede interna.",
          },
          401: unauthorized,
          429: rateLimited,
        },
      },
      delete: {
        summary: "Desfaz o REST Hook (unsubscribe)",
        security: apiKeySecurity,
        parameters: [
          {
            name: "id",
            in: "query",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        responses: {
          200: { description: "Assinatura desativada." },
          401: unauthorized,
          404: {
            description: "Assinatura inexistente ou de outra organizacao.",
          },
          429: rateLimited,
        },
      },
    },
    "/webhooks/test": {
      post: {
        summary: "Envia uma entrega de exemplo (Test trigger)",
        security: apiKeySecurity,
        responses: {
          202: { description: "Entrega de exemplo enfileirada." },
          401: unauthorized,
          404: { description: "Nenhum webhook ativo na organizacao." },
          429: rateLimited,
        },
      },
    },
    "/reports/{relatorio}": {
      get: {
        summary: "Relatorios agregados da organizacao",
        description:
          "Numeros prontos (resumo, funil, setores, fontes, campanhas, raspagens e workflows), " +
          "calculados sobre todas as paginas e nao apenas as primeiras 1000 linhas.",
        security: apiKeySecurity,
        parameters: [
          {
            name: "relatorio",
            in: "path",
            required: true,
            schema: { type: "string", enum: [...RELATORIOS] },
          },
        ],
        responses: {
          200: listResponse("Relatorio agregado."),
          401: unauthorized,
          404: { description: "Relatorio desconhecido." },
          429: rateLimited,
        },
      },
    },
  };

  for (const table of ALLOWED_TABLES) {
    paths[`/${table}`] = {
      get: {
        summary: `Lista ${table} da organizacao`,
        security: apiKeySecurity,
        parameters: listParameters,
        responses: {
          200: listResponse("Lista paginada."),
          401: unauthorized,
          429: rateLimited,
        },
      },
      // Stakeholders e somente leitura na API publica: o roteador so aceita
      // GET de colecao para ele, sem POST, PATCH nem DELETE.
      ...(table === "stakeholders"
        ? {}
        : {
            post: {
              summary: `Cria um registro em ${table}`,
              security: apiKeySecurity,
              parameters: [{ $ref: "#/components/parameters/IdempotencyKey" }],
              requestBody: {
                required: true,
                content: { "application/json": { schema: { type: "object" } } },
              },
              responses: {
                200: { description: "Registro criado." },
                401: unauthorized,
                403: { description: "A chave nao tem escopo de escrita." },
                429: rateLimited,
              },
            },
          }),
    };
    if (table !== "stakeholders") paths[`/${table}/{id}`] = resourceItem(table);
  }

  return paths;
};

export const PUBLIC_API_SPEC = {
  openapi: "3.1.0",
  info: {
    title: "LUX IA — API publica",
    description:
      "Prospeccao e inteligencia de vendas. Toda requisicao autentica pelo header X-API-Key e responde apenas com dados da organizacao dona da chave.",
    version: "1.0.0",
  },
  servers: [{ url: "/functions/v1" }],
  security: apiKeySecurity,
  paths: buildPaths(),
  components: {
    securitySchemes: {
      ApiKeyAuth: { type: "apiKey", in: "header", name: "X-API-Key" },
    },
    parameters: {
      IdempotencyKey: {
        name: "Idempotency-Key",
        in: "header",
        description:
          "Reenviar a mesma requisicao com a mesma chave devolve a resposta da primeira vez (header x-idempotency-hit: true) em vez de criar um segundo registro.",
        schema: { type: "string" },
      },
    },
    headers: {
      RetryAfter: {
        description: "Segundos ate a janela de quota reabrir.",
        schema: { type: "integer" },
      },
    },
  },
};
