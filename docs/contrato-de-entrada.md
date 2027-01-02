# Contrato de entrada das edge functions

Como um endpoint valida o corpo que recebe e como ele responde quando o corpo
não presta. Vale para toda edge function em `supabase/functions/`.

Módulos: `supabase/functions/_shared/contrato.ts` (validação e 422),
`supabase/functions/_shared/contrato-versao.ts` (v1/v2) e
`supabase/functions/_shared/contrato-compat.ts` (responder nas duas versões ao
mesmo tempo, enquanto a v1 é descontinuada).

## O problema

Medido em 2026-12-25 na `main` (`989006644`): das 80 edge functions, **52 leem
corpo de requisição** e **16 tinham schema zod**. As 16 respondiam em formatos
diferentes de erro:

> **Estado hoje:** os 52 passam pela camada e têm schema em
> `supabase/functions/<fn>/schema.ts`. A única exceção é o `scim`, que responde
> no envelope obrigatório da RFC 7644. Ver "A catraca".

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

Os outros 36 endpoints que leem corpo não validavam nada: campo com tipo errado
virava `null`/`undefined` em silêncio e o erro aparecia depois, como 500 com a
mensagem crua do Postgres ou do runtime.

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

### Dois contratos no mesmo endpoint

`contrato-compat.ts` é o que permite trocar o formato sem quebrar quem já
integra: a **v1 responde byte a byte o corpo de antes**, a v2 responde o formato
único, e as duas saem com `x-correlation-id` e com os cabeçalhos de versão.

```ts
const versao = resolverVersao(req, POLITICA_CONTRATO, { escopo, headers });
if (!versao.ok) return versao.resposta;

const r = await validarCorpoCompat(req, MeuSchema, {
  versao: versao.versao,
  politica: POLITICA_CONTRATO,
  escopo: "extension-ingest",
  headers: corsPara(req),
  // o literal copiado do index.ts, não uma versão "melhorada" dele
  legado: (fields) => ({
    status: 400,
    body: {
      error: "Payload invalido",
      issues: fields.map((c) => `${c.field}: ${c.message}`),
    },
  }),
  legadoJsonInvalido: () => ({ status: 400, body: { error: "JSON invalido" } }),
});
if (!r.ok) return r.resposta;
```

Quem está nesse regime hoje, porque tem integrador fora do repositório:
`extension-ingest` (extensão de navegador instalada), `public-api` (clientes da
API), `qa-ingest-run` (workflow do CI).

Na v2, JSON ilegível continua sendo **400 `json_invalido`** — 422 é só para JSON
bem formado que não passa no schema.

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

Mesmo modelo de `scripts/ci/lint-ratchet.mjs`. Hoje a lista de pendentes está
**vazia** e há **1** exceção permanente (`scim`). Endpoint novo que leia corpo
já nasce usando `validarCorpo`; entrar na lista exige justificativa escrita.

### A exceção do SCIM

O `scim` **não pode** responder no formato único: a RFC 7644 §3.12 obriga
`{"schemas":["urn:ietf:params:scim:api:messages:2.0:Error"],"detail":…,
"scimType":…,"status":…}`, e é esse corpo que Okta e Azure AD leem para decidir
se reenviam o provisionamento. Ele valida (`_shared/scim-core.ts`, testado); o
que muda é só o envelope. A catraca tranca isso nos dois sentidos: ele fica fora
da lista de pendentes **e** um teste exige que o envelope da RFC continue lá.

## A bateria por endpoint

`__tests__/contrato-dos-endpoints.test.ts` é uma tabela: cada endpoint é uma
linha com o payload que o chamador real manda, os campos obrigatórios, um valor
de tipo errado e um valor vazio. A bateria roda a mesma verificação em todos:

1. o payload válido passa (schema apertado demais quebra produção);
2. campo obrigatório ausente → `campo_obrigatorio`;
3. tipo errado → `tipo_invalido` / `valor_nao_aceito` / `formato_invalido`;
4. valor vazio é recusado e **não** vira `campo_obrigatorio` (o cliente mandou o
   campo — confundir os dois manda o integrador procurar no lugar errado);
5. a resposta tem sempre as mesmas 4 chaves, status 422 e a correlação repetida
   no cabeçalho.

Ao validar um endpoint novo, acrescente a linha dele. São **54** linhas e
**271** casos hoje. O `workflow-engine` ocupa 8 linhas porque é o único com
mais de um corpo: a forma vem de `?action=`, e cada ação tem o seu schema em
`workflow-engine/schema.ts`.

## Bateria de execução real (E503)

`__tests__/contrato-em-todo-endpoint.execucao.test.ts` vai além da tabela: importa
o `index.ts` de verdade (banco falso, sem rede) e envia a requisição ao
manipulador. O que se mede é a resposta e o log.

Cada endpoint da tabela tem uma **cor**, medida por execução:

| Cor                | O que significa                                                                                     |
| ------------------ | --------------------------------------------------------------------------------------------------- |
| `validacao`        | a recusa sai da camada: 400/422, `fields` com o campo, id no corpo, no cabeçalho e no log           |
| `acesso`           | recusa o acesso antes de ler o corpo (401/403): corpo quebrado nunca chega ao parser               |
| `fora-da-camada`   | responde em formato próprio mesmo com a camada ligada; a lacuna precisa ser fechada na própria função |

Medido hoje (**51 endpoints exercitados**, 562 casos: 309 aprovados, 0 falhas,
253 pulados por não se aplicarem à cor do caso): a tabela `CASOS` de
`__tests__/contrato-em-todo-endpoint.execucao.test.ts` cobre as 52 funções que
leem corpo, menos `scim` (envelope próprio da RFC 7644, teste em
`_shared/__tests__/scim-core.test.ts`). A varredura no fim do arquivo reprova
se um endpoint que lê corpo ficar fora da tabela.

Cada caso roda os mesmos `it` quando se aplicam à sua cor:
JSON quebrado → 400 `json_invalido` com o mesmo id no corpo, no cabeçalho e no
log; campo obrigatório ausente → 422 `campo_obrigatorio` com `fields`; tipo
errado → 422 `tipo_invalido`; campo fora do schema → 422 `validacao_falhou`;
dois pedidos em paralelo não trocam id; `x-test: 1` sai marcado no log e sem
a marca sai limpo; corpo válido não é recusado. As funções cuja cor é `acesso`
têm, além disso, dois `it` que travam a recusa de acesso de hoje (status
400/401/403/422 sem `fields`) e o log sem marca de teste, para o teste não
fingir que já está padronizado — fechar a lacuna é mover o caso para
`validacao`. Hoje nenhum caso está em `fora-da-camada`.

Resultado por cor (contagem da tabela `CASOS`):

- `validacao` (31 endpoints) — a recusa sai da camada; os 9 `it` de contrato
  rodam por caso (o de corpo vazio só onde `estrito`).
- `acesso` (20 endpoints) — a função recusa o acesso antes de ler o corpo; os
  dois `it` de acesso aceitam 400/401/403/422 sem `fields` e travam que o log
  do gate, sem `x-test`, não sai marcado como teste. Ex.: `ai-agent`,
  `email-verify`.

Os casos `acesso` têm a lacuna registrada acima: a correção é
mover a validação de corpo para antes da checagem de acesso ou padronizar o
formato de erro — fica para a próxima entrega, sem regressão (o teste trava o
comportamento medido hoje).

### Marca de tráfego de teste (`x-test`)

- Cabeçalho `x-test: 1` (aceito também `true`/`sim`, sem diferenciar maiúsculas).
  Foi incluído em `CABECALHOS_SDK` (`cors.ts`), então o navegador pode enviá-lo.
- Ligado **só** no log de erro interno (`registrarErroInterno`): a linha ganha
  `"teste": true`; sem a marca, não ganha a chave. É esse campo que a consulta
  ao log usa para separar tráfego de teste do real.
- A marca **nunca** dispensa login, permissão ou validação.

### 400/422 também no painel

`validarCorpo` repassa `req` para `respostaDeValidacao` / `respostaJsonInvalido`;
`registrarErroInterno` então chama `registrarErroDaEdge` com
`codigoHttp` 422 (validação) ou 400 (JSON inválido). O painel
(`client_error_reports`) deixa de registrar 500 nesses casos. Só grava quando a
requisição tem `traceparent` válido. Sem `req`, nada muda.
