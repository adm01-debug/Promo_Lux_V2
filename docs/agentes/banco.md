# Banco de dados — referência para agentes

Ler quando for rodar SQL, criar/aplicar migration, montar Postgres local ou auditar o estado do banco.
Resumo das regras no `AGENTS.md`; aqui está o detalhe. Errar o banco aqui é o erro mais caro do repo.

## Onde se trabalha

| Situação | Banco | Como |
|---|---|---|
| Diagnóstico | **produção, só leitura** | retrato da branch `contexto`, edge function de leitura, `supabase` CLI linkado no ref correto, ou painel. Acesso SQL por MCP depende da sessão (confira `get_project_url`) — sem um desses, a afirmação é `NÃO VERIFICADO` |
| Migration nova | arquivo em `supabase/migrations/` | `supabase migration new <slug>` → `npm run db:lint` → replay local → PR → **chame o dono** |
| Teste de comportamento de banco | **Postgres descartável** | `npm run db:start` + `supabase migration up --local` (ou `npm run db:reset`); nunca no projeto vivo |
| Migration destrutiva, segredos, rotação de chaves | **só com o dono do projeto** | — |

## Projeto OFICIAL

| O que | Valor |
|---|---|
| Projeto Supabase | **`pttzwlbidamibjssqiqb`** — "Promo Lux - V2" |
| URL | `https://pttzwlbidamibjssqiqb.supabase.co` |
| Dashboard | https://supabase.com/dashboard/project/pttzwlbidamibjssqiqb |
| Provisionamento | Lovable Cloud / organização `vercel_icfg_ljrwZ7dvf5ItsrP0HGRAyo48` |
| Evidência | `supabase/.temp/linked-project.json` · `.env` (`VITE_SUPABASE_PROJECT_ID`) · `.lovable/mcp/manifest.json` (issuer) · `supabase/functions/mcp/index.ts:220` · `docs/estado/03-dados-e-runtime.md` |
| Ledger de migrations | `supabase_migrations.schema_migrations` — lista em `docs/contexto/supabase/migrations.md` (branch `contexto`) |

### `pesfxhlbsjfmlysdkzhr` — ref divergente: **já removido do código**

Este ref **não é o projeto vivo** e **não aparece mais em nenhum arquivo** de `src/`, `supabase/` ou `e2e/`
(varredura de 2026-11-29: zero ocorrências). As três referências que existiam foram corrigidas:

- `supabase/config.toml:1` → hoje `project_id = "pttzwlbidamibjssqiqb"` (projeto oficial).
- `src/hooks/useWebScrape.ts:45` → hoje usa `import.meta.env.VITE_SUPABASE_URL`, sem URL cravada.
- `e2e/helpers/supabase.ts:18` → corrigido na etapa 006.

O pacote da função MCP também trazia o projeto de teste e foi corrigido na etapa 046; hoje
`supabase/functions/mcp/index.ts:220` diz `var projectRef = "pttzwlbidamibjssqiqb"`.

**Consequência:** a divergência **está resolvida**. Se este ref reaparecer em algum arquivo, é regressão —
pare e chame o dono. Ao rodar `supabase link`/`db push`, passe `--project-ref` explícito como boa prática.

### Bancos que NÃO são deste projeto (não escrever neles)

- `pgxfvjmuubtbowutlide` (MCP "SUPABASE - GESTÃO DE CLIENTES") e `doufsxqlfjyuvxuezpln`
  (MCP "SUPABASE - GESTÃO DE PRODUTOS") — outros sistemas. Se um MCP Supabase estiver carregado na sessão,
  **confira `get_project_url` antes de qualquer query**: nome de MCP não prova qual projeto respondeu.
- `tnnnlkbymytvtqngbbqh` — Zapp Web V2. Nada deste repo entra lá.

## Panorama do banco vivo

Contagens (tabelas, funções, políticas, rotinas, migrations) e linhas por tabela não são copiadas aqui,
porque envelhecem: leia `docs/contexto/supabase/README.md` e `stats.md` na branch `contexto`, gerados do
projeto oficial. O retrato datado de 2026-08-16 está em `docs/estado/03-dados-e-runtime.md` (histórico).
Tabela existir não é prova de uso, e não assuma trilha de auditoria completa: confira o trigger
`log_audit_event` da tabela.

## Medir tamanho e crescimento das tabelas (etapa 250)

Espaço é custo direto e tabela de log sem retenção só cresce — `docs/ESTADO_ATUAL.md` §R2 registra uma que
chegou a 1 GB antes de ganhar limpeza. A medição é versionada e **só leitura**, pode rodar em produção:

```bash
export SUPABASE_DB_URL='postgresql://...'        # projeto pttzwlbidamibjssqiqb
npm run db:tamanhos                              # imprime na tela
bash scripts/medir-tamanho-relacoes.sh saida.txt # grava o relatório
```

Sai em 6 seções: (1) dez maiores relações com dados/índices/TOAST e linhas vivas e mortas; (2) taxa de
crescimento aproximada (`n_tup_ins` desde o último `stats_reset`, com o balanço inserção × remoção —
`SO CRESCE` marca quem não apaga nada); (3) quais das dez aparecem em `DELETE`/`TRUNCATE` dentro de alguma
função de `public`; (4) índices com `idx_scan = 0`; (5 e 6) jobs de `pg_cron` que apagam dado e todos os
jobs, para cruzar. SQL em `scripts/sql/medir-tamanho-relacoes.sql` e `scripts/sql/medir-limpeza-cron.sql`.

Sem `SUPABASE_DB_URL` o script **falha** (exit 1) em vez de sair verde: resultado vazio aqui seria lido
como "tabelas pequenas", o contrário do que o levantamento apura (compare com a regra 8 abaixo). Leia as
seções 2 e 3 juntas: relação grande, com `SO CRESCE` e sem função de limpeza é candidata a retenção — e
**cada retenção nova é etapa própria, com aprovação do dono, porque apaga dado**.

## Regras de migration

1. **Nome:** `<timestamp 14 dígitos>_<slug>.sql`, gerado por `supabase migration new <slug>`. Sem timestamp
   duplicado (quebra a ordenação determinística do CLI). Validado por `npm run db:lint`
   (`scripts/check-migrations.sh`).
2. **Toda `CREATE TABLE` em `public` leva `GRANT` + `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` na mesma
   migration.** Sem `GRANT`, o PostgREST devolve `permission denied`; sem RLS, a tabela nasce aberta. O lint
   é estrito para timestamp `>= 20260727000000` (`MIGRATIONS_BASELINE`) e só avisa para as anteriores —
   **aviso de legado não é licença para copiar o padrão antigo**.
3. **Proibido:** `ALTER DATABASE` e criar/alterar/derrubar objetos nos schemas gerenciados
   (`auth`, `storage`, `realtime`, `supabase_functions`, `vault`). Referenciar `auth.uid()` numa policy ou
   `REFERENCES auth.users` é legítimo.
4. **Ordem obrigatória: arquivo → PR → dono aprova → merge em `main`. Trate o merge como aplicação em
   produção — e saiba que não é o `db-migrations.yml` que aplica.** Dois fatos medidos em 2026-12-02 que
   não batem com o que estava escrito aqui:
   - o job `apply` do `db-migrations.yml` tem `if: github.event_name == 'workflow_dispatch'`
     (`.github/workflows/db-migrations.yml`, job `apply`); no run 46910099581 (push em `main` com migration nova)
     ele saiu **skipped** e o run terminou `success`. Push e PR só validam (lint + replay em banco
     efêmero; o `plan` só roda em PR);
   - mesmo assim a migration **chegou ao banco de produção** poucos minutos depois do merge, sem ninguém
     disparar o workflow: a suíte da etapa 285, que falava com a Data API de produção e falhava em 2 casos
     (`anon` lia `health_checks` e executava `dlq_health_metrics`), passou a 78/78 no run 46913530884
     enquanto o `apply` ainda estava na fila. Mesmo padrão da etapa 029 (remoção de `exec_sql`).
   **Quem aplica, identificado com evidência: o Supabase Branching ("Supabase for Git"), ligado neste
   repositório para o projeto `pttzwlbidamibjssqiqb`.** Em cada pull request o bot `supabase[bot]` cria um
   banco de prévia e aplica ali as migrations novas; no merge para a branch de produção (`main`) ele
   promove para o banco de produção. Evidência na PR #403: comentário do `supabase[bot]` com
   `[supa]:svnuzxnsrxokeyfvecxm` (banco de prévia da branch), `Migrations ✅ Wed, 02 Dec 2026 14:46:27 UTC`
   e `Database/Services/APIs ✅`; o check `Supabase Preview` saiu `success` no head `9e46be0c`. O próprio
   comentário avisa: "Tasks are run on every commit but only new migration files are pushed" — ou seja,
   arquivo de migration novo é aplicado; mudar um arquivo já aplicado não refaz nada.
   Consequência: `api.supabase.com` responde `401 Invalid access token` nesta sessão e não há MCP de SQL
   para o projeto, então **a confirmação do estado do banco se faz pela suíte da etapa 285**, que fala com
   a Data API de produção. Consequência prática: **nunca mergeie
   migration contando que ela só vai para o banco depois de alguém aprovar.** O `apply` manual continua
   servindo para reconciliar o histórico e passa por `scripts/check-migration-target.sh`, que recusa ref
   ausente, mal formado ou diferente de `EXPECTED_PROJECT_REF`, com aprovação no Environment `Production`.
   Nunca `supabase db push` à mão.
5. **`REVOKE`, `DROP`, rename ou mudança de contrato de função usada pelo front/edges: nunca antes do deploy
   do código correspondente.** Com deploy automático pela Vercel no merge, o intervalo é curto, mas não é zero.
6. **O ledger existe e está alinhado.** `supabase_migrations.schema_migrations` existe no projeto vivo e
   registra as mesmas migrations que estão em `supabase/migrations/` (conferido em 2026-11-22 e mantido pelo
   workflow `db-migrations.yml`). Ainda assim, **confirme por catálogo** antes de mexer
   (`pg_get_functiondef`, `pg_policies`, `pg_indexes`, `information_schema`): ledger e banco podem divergir,
   e uma migration marcada como aplicada nem sempre é a que está em vigor.
7. **6 migrations chegaram corrompidas em base64 e foram reconstruídas.** Os arquivos no repositório hoje
   estão em SQL legível (`C13 (reconstrucao)`, `D18 (reconstrucao)`) e **5 dos 6 objetos existem em produção**
   (medido em 2026-12-07): `assert_service_or_admin()`, `v_extensions_audit`, `warmup_profiles`,
   `workflow_run_events` e `company_analytics_summary()` **existem**; só `ab_assignments` **não existe** —
   a `C14` continua sem objeto em produção. Contexto histórico dos 6 arquivos:
   `20260721083823_A1-assert-service-or-admin-guard.sql` (`assert_service_or_admin()`),
   `20260721084800_A3A4-extensions-audit-partial-indexes.sql` (view `v_extensions_audit`),
   `20260721235001_C13-campaign-warmup-throttling.sql` (tabelas `warmup_profiles`, `campaign_warmup_state` e RPC `get_warmup_slot()`),
   `20260721235500_C14-ab-testing-assignment-chisquare.sql` (tabela `ab_assignments`),
   `20260722000001_D18-durable-workflow-execution.sql` (tabela `workflow_run_events`),
   `20260722000500_H37-company-analytics-rpcs.sql` (RPCs `company_analytics_summary()`, `company_growth_trend()`, `company_ipc_distribution()`).
   **Decodificar essas seis é ação de produção** (entram no `db push` no merge seguinte) — só com o dono.
   Nenhum código vivo referencia esses objetos (`grep` em `src/`, `supabase/`, `scripts/` → zero), então
   não há incidente ativo: é entrega perdida, não quebra.
8. **Guards de banco só valem com `SUPABASE_DB_URL` exportada.** Os cinco guards saíam com `exit 0` e um
   aviso quando a variável estava vazia (verde sem ter consultado nada). Desde 2026-12-03 (etapas 001/002 do
   `docs/qa/04-PLANO.md`) eles carregam `scripts/_db-guard.sh`: com `CI`/`GITHUB_ACTIONS` definida e URL
   vazia o build **falha**; fora do CI avisa e sai com 0. O segredo `SUPABASE_DB_URL` **existe** no
   repositório desde 2026-12-03 (connection string do pooler de sessão, senha percent-encoded), então os
   guards consultam o banco de verdade e comparam contra os baselines versionados em `scripts/sql/*.txt`.
   A comparação é bidirecional: exposição nova falha o build, e linha de baseline que deixou de corresponder
   ao banco também (baseline zumbi esconde regressão). Ao aplicar um `REVOKE`/`GRANT` em produção, ajuste o
   `.txt` correspondente **na mesma migration**.
9. Runbooks: `docs/runbooks/migrations.md`, `docs/runbooks/migration-template.md`,
   `docs/runbooks/disaster-recovery.md`. ERD e tabelas principais: `docs/erd.md`,
   `docs/schema-tabelas-principais.md` (indice; o schema completo esta em
   `docs/contexto/supabase/`, na branch `contexto`).

Sessões paralelas commitam no mesmo repo e miram o mesmo banco: re-sync antes de editar e confira o maior
timestamp em `supabase/migrations/` **e** as PRs abertas tocando a pasta antes de criar arquivo.
