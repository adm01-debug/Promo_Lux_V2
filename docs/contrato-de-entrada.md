# Contrato de entrada das edge functions

Como um endpoint valida o corpo que recebe e como ele responde quando o corpo
não presta. Vale para toda edge function em `supabase/functions/`.

Módulos: `supabase/functions/_shared/contrato.ts` (validação e 422) e
`supabase/functions/_shared/contrato-versao.ts` (v1/v2).

## O problema

Medido em 2026-12-25 na `main` (`989006644`): das 80 edge functions, **52 leem
corpo de requisição** e **16 tinham schema zod**. As 16 respondiam em formatos
diferentes de erro:

| Endpoint                                      | Hoje                                                                       |
| --------------------------------------------- | -------------------------------------------------------------------------- |
| `web-scrape-enqueue`, `-discover`, `-extract` | `400 { error: "invalid_body", details: <flatten do zod> }`                 |
| `extension-ingest`                            | `400 { error: "Payload invalido", issues: ["linkedin_url: obrigatorio"] }` |
| `message-send`                                | `400 { error: "<mensagem>", campo: "to" }`                                 |
| `public-api`                                  | `400 { error: "Payload invalido", details: ["cnpj invalido: ..."] }`       |
| `qa-ingest-run`                               | `400 { error: "invalid payload", details: { invalidIndexes: [0] } }`       |
| `scim`                                        | `400 { schemas: [...], detail, scimType, status }` (formato da RFC 7644)   |
| `webhook-dispatcher`                          | não valida: corpo inválido vira `{}` em silêncio                           |

Quem integra tinha de tratar sete formatos, e a maioria deles não diz **qual
campo** reprovou.

## O formato único (422)

```json
{
  "error": "Dados inválidos.",
  "code": "validacao_falhou",
  "correlation_id": "9f2c…",
  "fields": [
    {
      "field": "url",
      "code": "campo_obrigatorio",
      "message": "Campo obrigatório ausente."
    },
    {
      "field": "formats[0]",
      "code": "valor_nao_aceito",
      "message": "Valor não aceito. Aceitos: markdown, html, links."
    }
  ]
}
```

- `error` — texto que a tela mostra.
- `code` — `validacao_falhou`, sempre. É o que o código do front testa.
- `correlation_id` — mesma chave no log e no cabeçalho `x-correlation-id`.
- `fields` — uma linha por campo reprovado. `field` usa notação de cliente
  (`config.keywords[0]`).

### Códigos de campo

| `code`               | Quando                                                |
| -------------------- | ----------------------------------------------------- |
| `campo_obrigatorio`  | o campo não veio                                      |
| `tipo_invalido`      | veio com outro tipo (inclui `null` explícito)         |
| `valor_vazio`        | texto `""` ou lista `[]` onde o schema exige conteúdo |
| `fora_do_intervalo`  | fora do mínimo/máximo de tamanho ou faixa             |
| `valor_nao_aceito`   | fora do enum/literal; a mensagem lista os aceitos     |
| `formato_invalido`   | url, e-mail, uuid, data, expressão                    |
| `campo_desconhecido` | campo que o schema não conhece (schema estrito)       |
| `valor_invalido`     | reprovou numa regra própria (`refine`)                |

Esse vocabulário é **congelado** por teste
(`__tests__/contrato-em-todo-endpoint.test.ts`): renomear um código quebra o
front em silêncio, então a mudança tem de ser consciente.

### 422 e 400

- **422** — corpo bem formado que não passa no schema. Tem `fields`.
- **400 `json_invalido`** — corpo que nem é JSON. `fields` é lista vazia: não há
  campo a apontar. Mesmas quatro chaves, para o cliente ter um tratamento só.

### O que nunca sai na resposta

O **valor recebido**. Corpo de requisição carrega e-mail, telefone, cookie e, em
alguns endpoints, token no próprio campo. A resposta diz o nome do campo e o que
se esperava dele; o log guarda `campo:codigo`, nunca o valor.

## Como usar num endpoint

```ts
import { z } from "https://esm.sh/zod@3.23.8";
import { validarCorpo } from "../_shared/contrato.ts";
import { corsPara } from "../_shared/cors.ts";

const Corpo = z.object({
  url: z.string().url(),
  priority: z.number().int().min(0).max(10).default(0),
});

Deno.serve(async (req) => {
  const r = await validarCorpo(req, Corpo, {
    escopo: "meu-endpoint",
    headers: corsPara(req),
  });
  if (!r.ok) return r.resposta; // 422 ou 400, já no formato único
  const corpo = r.dados; // tipado pelo schema
});
```

`validarValor(valor, schema, opcoes)` faz o mesmo para quem já tem o valor
(query string, corpo lido antes). `corpoVazioComoObjeto: true` aceita `POST` sem
corpo como `{}`, para endpoint cujos campos são todos opcionais.

A camada **não importa zod**: aceita qualquer objeto com `safeParse`. Por isso o
mesmo módulo serve ao zod 3.23.8 das edge functions e ao zod 4.6.7 do front, e
os testes rodam contra as duas versões — o vocabulário de issue mudou entre elas
(`invalid_enum_value` → `invalid_value`, `invalid_string` → `invalid_format`) e
o mapeamento tem de dar o mesmo resultado nas duas.

> **Detecção de campo ausente.** Nenhuma das duas versões do zod marca isso de
> forma confiável: uma `message`/`required_error` própria no schema apaga o
> sinal na issue. A camada decide olhando o corpo recebido no caminho do campo.

## Versão de contrato (v1/v2)

A assinatura HMAC dos webhooks já tinha v1 e v2 convivendo
(`docs/webhooks.md`). O **corpo** não tinha: `{ event, data, timestamp }` é o
mesmo desde a primeira versão e não há como evoluir sem quebrar todo integrado
de uma vez.

### Entrada

O cliente pede a versão em ordem de precedência:

1. cabeçalho `X-Contract-Version: v2`
2. `?contract_version=v2` (ou `?v=v2`)
3. segmento no caminho, **depois** do nome da função: `/functions/v1/public-api/v2/leads`

O `/v1/` do gateway do Supabase não conta — ele é fixo em toda edge function.

Sem pedido nenhum, vale o `padrao` da política, que é sempre a **mais antiga
ainda suportada**: cliente que não sabe de versão continua recebendo o que
recebia. Versão fora da política responde 422 no formato único, apontando
`x-contract-version` como campo.

### Saída (webhooks)

A versão vem do cadastro do webhook (`webhooks.contract_version`). Coluna
ausente, nula ou com valor inválido → `padrao`. É isso que deixa o módulo
utilizável **antes** de a coluna existir: enquanto a migration não for aplicada,
todo webhook segue em v1.

|                       | v1                                | v2                                                                   |
| --------------------- | --------------------------------- | -------------------------------------------------------------------- |
| corpo                 | `{ event, data, timestamp }`      | `{ contract_version, id, type, occurred_at, organization_id, data }` |
| identidade da entrega | só no header `X-Webhook-Delivery` | também em `id`, para idempotência                                    |
| organização           | só dava para inferir de `data`    | em `organization_id`                                                 |

O envelope v1 tem **exatamente** três chaves, trancado por teste de igualdade:
acrescentar chave ali quebra cliente com schema estrito.

### Descontinuar

Declarativo. Enquanto `v1` estiver em `suportadas`, ela responde — e toda
resposta/entrega sai com os cabeçalhos da RFC 9745/8594:

```
Deprecation: 2026-12-25
Sunset: Wed, 01 Jul 2026 00:00:00 GMT
Link: <https://…/docs/webhooks>; rel="deprecation"
```

O integrador descobre pelo próprio tráfego, sem depender de e-mail. Tirar `v1`
de `suportadas` é o corte: a partir daí ela responde 422.

## A catraca

`__tests__/contrato-em-todo-endpoint.test.ts` varre
`supabase/functions/*/index.ts` e exige que todo endpoint que lê corpo use a
camada **ou** esteja na lista `PENDENTES`. A lista só encolhe:

- endpoint **novo** sem validação reprova na hora;
- endpoint já resolvido tem de sair da lista (o teste cobra);
- quem usa a camada não pode voltar ao formato antigo (`invalid_body`,
  `error.flatten()`).

Mesmo modelo de `scripts/ci/lint-ratchet.mjs`. Hoje há **52** pendentes; ao
validar um endpoint, apague a linha dele.
