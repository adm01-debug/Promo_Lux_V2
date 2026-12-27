# Levantamentos 055 e 057 — o que medir e como

**Estado: NÃO VERIFICADO em produção.** A sessão que escreveu este documento não
teve acesso ao banco oficial `pttzwlbidamibjssqiqb` (sem MCP de SQL, sem Docker,
sem rede para o Postgres). Nenhum número abaixo foi coletado — o que está
entregue são as **consultas versionadas** que produzem os números e a decisão que
cada um destrava. Quem rodar preenche as tabelas e o dono decide.

Rodar ambas em **somente leitura**, com `SUPABASE_DB_URL` do projeto oficial:

```bash
psql "$SUPABASE_DB_URL" -f scripts/sql/levantamento-055-jobs-importados.sql
psql "$SUPABASE_DB_URL" -f scripts/sql/levantamento-057-entregas-webhook.sql
```

---

> **Atualização de 2026-12-27:** o agendamento citado na etapa 057 já existe (rotina `webhook-dispatcher-1min`,
> ativa no retrato `docs/contexto/supabase/cron.md` da branch `contexto`), então a pergunta "antes de ligar"
> ficou para trás. As tabelas abaixo continuam sem valor: exigem leitura em produção, não feita.

---

## Etapa 055 — jobs importados indevidamente (achado G16-3)

**Consulta:** `scripts/sql/levantamento-055-jobs-importados.sql`

**O que aconteceu.** Até a etapa 054, a ação `list` do `gmaps-proxy` chamava
`GET https://gmaps.atomicabr.com.br/api/v1/jobs` — endpoint do fornecedor que
**não aceita credencial** e devolve a listagem compartilhada entre os clientes
dele — e inseria **cada job devolvido** na base de quem pediu, como se fosse
dele. Hoje aquele trecho só **atualiza** job que a organização já tem
(`supabase/functions/gmaps-proxy/index.ts:286-324`), e o que chega sem vínculo
local vira um aviso de log (`external_job_sem_vinculo_local`, `:301`).

**Como a consulta separa o que é importado do que é legítimo** — quatro sinais,
reportados em colunas separadas para o dono ver divergência em vez de um número
único:

| Sinal | Job legítimo | Job importado |
| --- | --- | --- |
| `trace_id` | sempre gravado (`gmaps-proxy/index.ts:431`) | `NULL` |
| `config` | tem `keywords` (`:400-418`) | copiava o `Data` do fornecedor |
| `started_at` | marcado no ciclo de vida | `NULL` |
| `external_id` | preenchido no `create` ou `places:<id>` | preenchido com o `ID` do fornecedor |

**O que decidir com o resultado:**

1. **Volume por organização** (055.1/055.2) — se for baixo, apagar é barato; se
   for alto, apagar mexe em números que o cliente já viu.
2. **Mesmo `external_id` em mais de uma organização** (055.3) — é a prova direta
   de vazamento cruzado. Se vier com linhas, o fornecedor precisa ser avisado.
3. **Empresas que entraram na carteira por esses jobs** (055.4) — este é o dado
   que não dá para apagar sem conversa: empresa importada pode já ter negócio,
   contato e campanha em cima.

**Preencher ao rodar:**

| Métrica | Valor |
| --- | --- |
| Jobs com `external_id` (gmaps) | _a medir_ |
| Suspeitos pelos dois sinais | _a medir_ |
| Organizações afetadas | _a medir_ |
| `external_id` em mais de uma organização | _a medir_ |
| Empresas vinculadas a jobs suspeitos | _a medir_ |

**Nenhuma escrita.** A etapa é de levantamento: o que fazer com os registros é
decisão do dono, em etapa própria.

---

## Etapa 057 — entregas de webhook acumuladas (achado G16-2)

**Consulta:** `scripts/sql/levantamento-057-entregas-webhook.sql`

**O que aconteceu.** O gatilho de banco enfileira a entrega com
`status = 'pending'` (`20260422203255_*.sql:113`, gatilhos em `:119-124`), mas
**nenhuma migration agenda o `webhook-dispatcher`** — a busca pelo nome em
`supabase/migrations/` devolve só comentários. O único chamador versionado é o
botão de reenvio da interface (`src/hooks/useWebhooks.ts:125`). Ou seja: a fila
tem produtor e, pelo que o repositório mostra, nunca teve consumidor agendado.

**Por que isso vem ANTES da etapa 056.** A 056 liga o agendamento. No primeiro
ciclo, o entregador busca tudo que estiver em `pending`/`retrying`
(`supabase/functions/webhook-dispatcher/index.ts:136`) e dispara. Se houver
acúmulo antigo, o endpoint do cliente recebe de uma vez avisos de meses atrás —
e, para quem usa webhook para criar tarefa ou mandar e-mail, isso é um estrago
visível.

**O que decidir com o resultado:**

1. **Volume em `pending`/`retrying` e idade da mais antiga** (057.1/057.2) — se
   a mais antiga tiver meses, descartar antes de ligar é o caminho seguro.
2. **Quais organizações recebem a enxurrada** (057.3) — quem precisa ser avisado
   antes.
3. **`delivered_at` em branco em 100% das linhas** (057.5) — é a confirmação, no
   dado, de que o entregador nunca rodou sozinho. Se houver `delivered_at`
   preenchido, existe agendamento **não versionado** no banco e o achado G16-2
   muda de leitura.

**Pergunta para o dono (resposta necessária antes do merge da 056):**

> As entregas em `pending`/`retrying` com mais de **7 dias** devem ser marcadas
> como `failed` (descartadas, sem tentativa) antes de o agendamento ser ligado,
> ou todas devem ser entregues?

**Preencher ao rodar:**

| Métrica | Valor |
| --- | --- |
| A entregar no primeiro ciclo (`pending` + `retrying`) | _a medir_ |
| Mais velhas que 7 dias | _a medir_ |
| Mais velhas que 30 dias | _a medir_ |
| Endpoints que receberiam | _a medir_ |
| Data da mais antiga | _a medir_ |
| Entregas com `delivered_at` preenchido | _a medir_ |

**Nenhuma escrita.**

---

## Estado da execucao em 2026-01-02

As duas tabelas acima continuam sem valor preenchido, e a razao e operacional, nao
descuido. Registrado aqui para que a proxima sessao nao repita a tentativa do
mesmo jeito.

**O que foi tentado:** rodar as consultas de leitura pela conexao do
repositorio. O workflow dedicado
`.levantamento/055-057.sql` (executado por `psql` fora do repositorio, em
branch descartavel) foi disparado no run
`51992849137` e ficou `queued` sem nenhum runner assumir o job durante mais de
20 minutos, igual aos demais runs da conta no mesmo periodo.

**Por que a medicao nao roda localmente:** a credencial de banco nao esta
disponivel em disco. A pasta `Promo_Lux_V2 - Supabase/` guarda somente hashes
SHA-256 em `secrets.json`; nao existe `.pgpass`, `DATABASE_URL` nem
`SUPABASE_DB_URL` em nenhum `.env` do repositorio. O valor real vive apenas no
secret do Actions, que exige runner para ser usado.

**Consequencia:** as 11 metricas seguem sem valor, e nenhuma decisao sobre 055
ou 057 deve ser tomada por estimativa. Enquanto a fila do Actions nao voltar,
estas etapas ficam bloqueadas por infraestrutura, nao por codigo.
