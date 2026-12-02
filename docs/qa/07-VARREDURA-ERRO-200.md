# Varredura de erro devolvido como sucesso (etapa 192)

Gerado em 2026-12-02 a partir das **64 edge functions** de `supabase/functions/`
(63 com `index.ts`; `_shared/` é biblioteca e não responde requisição).

Contexto: a etapa 191 corrigiu `supabase/functions/lusha-cookie-health/index.ts`,
que devolvia **HTTP 200** com `{status:"error"}` no corpo — o painel lê o código
HTTP e marca verde. A etapa 192 pergunta se o mesmo padrão existe em outras
funções.

## Como a varredura foi feita

O `grep -rn -B3 "status: 200"` sugerido pelo plano dá 0 resultado útil neste
repositório: a maioria das respostas de sucesso **não escreve `status`** (o
padrão do `Response` já é 200), então o erro-como-sucesso não aparece perto da
palavra `status`. Troquei por três buscas estruturais (parênteses e chaves
balanceados, não regex de linha), todas sobre `supabase/functions/*/index.ts`:

| # | Busca                                                                                                                    | Candidatos |
| - | ------------------------------------------------------------------------------------------------------------------------ | ---------- |
| A | `new Response` cujo **corpo** sinaliza erro (`error:`, `ok:false`, `"error"`, `success:false`) e cujo status é 2xx ou ausente | 3          |
| B | `new Response` com status 2xx cujo corpo traz **agregado de falha ou flag derivada** (`ok`, `errors`, `failed`, `degraded`, `unhealthy`, `allPassed`) | 14         |
| C | `new Response` **dentro de um bloco `catch`** com status 2xx ou ausente                                                   | 0          |

A busca C é a mais direta ("bloco de captura que devolve 200") e veio vazia:
nenhuma função devolve resposta de dentro de um `catch` sem código de erro. O
caso da etapa 191 estava justamente em `catch`, e já foi corrigido.

Também contei, para registro, os `catch` que **só escrevem no log** e deixam o
fluxo seguir: **70 ocorrências**. Não são erro-como-sucesso por si — são a
decisão deliberada de "melhor esforço" (gravar auditoria, mandar alerta,
reportar falha de disjuntor). Onde isso esconde falha de verdade está marcado na
tabela abaixo.

## Classificação caso a caso

| Arquivo:linha                                      | O que devolve                                                         | Veredito                                                                                                                                                                                       |
| -------------------------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lusha-cookie-health/index.ts:92`                  | HTTP 200 + `status:"error"` quando o vault responde fora de 2xx       | **CORRIGIDO nesta PR** → HTTP 500. É o mesmo defeito da etapa 191, dez linhas acima do bloco que ela arrumou, num ramo diferente do mesmo `try`. Passou batido porque não está dentro do `catch`. |
| `vault-cookie-health/index.ts:202`                 | HTTP 200 + `ok:true` mesmo com `vault_available:false`                | **manter** — o trabalho desta função (gravar os retratos e avaliar alertas) deu certo; o que caiu foi o vault, e isso é reportado pelo canal próprio: a linha gravada com `vault_available=false` e os alertas de `evaluate_vault_cookie_alerts`. Devolver 5xx aqui faria o painel perder o retorno (`VaultCookiesPanel.tsx:232` lê as contagens) sem acrescentar informação. |
| `track-click/index.ts:97`                         | HTTP 302 mesmo quando o registro do clique falha                      | **manter** — legítimo, o caso que a própria etapa manda preservar: quem chama é o navegador do destinatário do e-mail. Falhar o redirecionamento por causa da métrica quebraria o link para o cliente. |
| `track-open/index.ts:75`                          | pixel 1×1 com HTTP 200 mesmo quando o registro falha                  | **manter** — mesmo motivo; é imagem dentro de e-mail já entregue.                                                                                                                              |
| `oracle-push-bitrix/index.ts:150,197`              | HTTP 200 + `summary.errors: 0`                                        | **manter** — falso positivo da busca: `errors` é contador zerado de atalho ("nada a enviar"), não sinal de erro.                                                                                |
| `cnpj-enrich-worker/index.ts:213`                  | HTTP 200 + `ok:true` com `summary.failed` possivelmente > 0           | **manter** — é trabalhador de fila: o resultado de cada item vai para `cnpj_enrich_queue` (`status`, `last_error`), que é o que a tela e o DLQ leem. A rodada do lote de fato terminou. Falha da rodada inteira já sai 500 (linha 218). |
| `rls-tests/index.ts:472`                           | `status: allPassed ? 200 : 422`                                       | **já correto** — teste que falha sai 422.                                                                                                                                                       |
| `health/index.ts:142`                              | `status: results.status === "healthy" ? 200 : 503`                    | **já correto** — é o padrão de referência.                                                                                                                                                      |
| `dlq-alerts/index.ts:160,165`                      | 200 no sucesso, 500 no `catch`                                        | **já correto** — o plano cita esta função como exemplo bom.                                                                                                                                      |
| `circuit-breaker-alerts/index.ts:100`              | HTTP 200 + `ok:true`                                                  | **já correto** — as duas falhas possíveis (captura e avaliação) saem 500 nas linhas 76 e 87.                                                                                                     |
| `system-recovery-status/index.ts:58`               | HTTP 200 + `ok:true, health`                                          | **já correto** — erro da consulta sai 500 na linha 52; `health` é o estado, lido do corpo.                                                                                                       |
| `org-violation-alerts/index.ts:249`                | HTTP 200 + `ok:true, dispatched`                                      | **já correto** — falha de avaliação sai 500 antes; `dispatched` é contagem de trabalho feito.                                                                                                    |
| `pg-net-watchdog/index.ts:32,90`                   | HTTP 200 + `ok:true` com `breach`                                     | **manter** — é relatório de vigia: `breach:true` é o resultado esperado da medição, não falha da função. O alerta sai pelo canal de notificação (`notified`).                                    |
| `retry-policy-tuner/index.ts:153`, `qa-ingest-run/index.ts:242`, `purge-soft-deleted/index.ts:44` | HTTP 200 + `ok:true` | **já correto** — todos os ramos de falha saem 4xx/5xx.                                                                                      |
| `gmaps-proxy/index.ts:168`                         | HTTP 200 + `ok:true, api_online`                                      | **não avaliado nesta PR** — arquivo sob outra PR em andamento. `api_online:false` com 200 merece a mesma análise de `vault-cookie-health`; anotado nos próximos passos. |

## Resultado

**1 defeito confirmado e corrigido** (`lusha-cookie-health/index.ts:92`),
**0 pendentes** fora de `gmaps-proxy`, que está em outra PR.

A varredura também mostra por que o padrão não se espalhou: 11 das 14 respostas
de sucesso com `ok:true` já têm todos os ramos de falha saindo 4xx/5xx, e os 4
casos de 2xx deliberado (`track-click`, `track-open`, `pg-net-watchdog`,
`vault-cookie-health`) têm canal próprio de reporte. O risco de reincidência
agora está travado em código, não só em revisão: `respostaDeErro` de
`supabase/functions/_shared/erro-resposta.ts` **lança `RangeError` se receber
status < 400**, então uma resposta de erro montada pelo auxiliar único não pode
mais sair com 2xx (teste em `_shared/__tests__/erro-resposta.test.ts`).

## Nenhuma migration

Esta varredura não exige DDL: tudo é código de edge function. Nada a registrar
no fluxo de `docs/agentes/banco.md`.
