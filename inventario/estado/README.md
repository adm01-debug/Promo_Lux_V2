# Estado real do projeto — inventário gerado

Pasta de **dados gerados por script**, não de relatórios escritos à mão. É a fonte de consulta dos
agentes para "o que existe hoje" no código. Se um número aqui divergir do que você mediu, regere o
arquivo em vez de corrigir à mão.

| Arquivo | Como gerar | O que tem |
|---|---|---|
| `edges.json` | `npm run inventario:edges` (`node scripts/inventario/gerar-repo.mjs`, exige `ripgrep`) | as 79 edge functions de `supabase/functions/`: linhas, segredos lidos (`Deno.env.get`) e quem invoca cada uma (`src/`, migrations, outras edges, `e2e/`, CI) |
| `tabelas-uso.json` (não versionado) | `node scripts/inventario/gerar-repo.mjs < lista-de-tabelas.txt` | quantos `.from('tabela')` cada tabela tem em `src/` e `supabase/functions/` |
| `crons.json` | `npm run inventario:crons` (`node scripts/inventario/gerar-crons.mjs`) | os agendamentos `pg_cron` **declarados nas migrations**: nome, expressão, alvo (edge function ou função SQL) e a migration que manda |

## Como ler `crons.json`

- É o **estado líquido do versionado**: as migrations são lidas em ordem de nome (a ordem em que o
  Supabase as aplica) e cada `cron.schedule` / `cron.unschedule` é aplicado sobre um mapa. `cron.schedule`
  é idempotente pelo nome, então a última migration que cita um nome é a que vale — é ela que aparece no
  campo `migration`.
- **Não lê o banco.** Agendamento criado pelo painel, sem migration, não aparece aqui. Confrontar com
  produção é a conferência descrita abaixo.
- `ativos` são os que rodam; `desativados` existem no banco, mas foram pausados por
  `cron.alter_job(..., active := false)` (campo `desativado_por`). `ausentes_em_producao` são nomes que as
  migrations deixam pausados e que não existem em produção (lista fixa em `gerar-crons.mjs`).
- `desagendados` são nomes que uma migration removeu e nenhuma posterior recriou. `unschedule_sem_nome`
  conta as remoções em laço por `command ilike` (sem nome literal), que o script não resolve.
- `edges_alvo_sem_pasta_no_repo` cruza o alvo de cada job com `supabase/functions/`: job apontando para
  edge function que saiu do repositório continua funcionando (o deploy roda sem `--prune`), então cruze
  com `supabase/functions/retired.txt` antes de concluir qualquer coisa.
- **Contar `cron.schedule` com grep de uma linha subconta.** `grep -rhoE "cron\.schedule\('[^']+'"`
  devolve 18 porque não casa as chamadas quebradas em várias linhas; o estado real do versionado tem 46
  ativos e 13 desativados.
  Foi assim que `send-scheduled-reports-hourly`
  (`supabase/migrations/20261121230000_scheduled_reports_bulk_imports_role_permissions.sql:355`) foi
  classificado como "não versionado" estando versionado.

### Conferir contra o banco de produção (precisa de acesso SQL)

Sem acesso ao banco **não há como afirmar o que está rodando** — `crons.json` diz o que o repositório
declara, não o que o `pg_cron` executa. Com acesso (painel do projeto `pttzwlbidamibjssqiqb` → SQL
Editor, ou `psql "$SUPABASE_DB_URL"`), rode as duas consultas abaixo, somente leitura:

```sql
-- 1. O que está agendado agora, e o que cada job chama
select jobid, jobname, schedule, active,
       substring(command from 'functions/v1/([a-z0-9-]+)') as edge_function
  from cron.job
 order by jobname;

-- 2. Resultado dos últimos 30 dias por job (sucesso, falha e última execução)
select j.jobname,
       count(*) filter (where d.status = 'succeeded') as ok,
       count(*) filter (where d.status <> 'succeeded') as falhas,
       max(d.start_time)                              as ultima_execucao,
       (array_agg(d.return_message order by d.start_time desc))[1] as ultima_mensagem
  from cron.job_run_details d
  join cron.job j on j.jobid = d.jobid
 where d.start_time > now() - interval '30 days'
 group by j.jobname
 order by falhas desc, j.jobname;
```

Compare `jobname` e `active` da consulta 1 com os nomes de `ativos` e `desativados` em `crons.json`:

- **no banco e não no arquivo** → agendamento só existe em produção; versione numa migration
  idempotente, sem mudar horário nem frequência;
- **no arquivo e não no banco** → a migration não foi aplicada, ou alguém desagendou pelo painel;
- **em ambos com `schedule` diferente** → o painel sobrepôs a migration; decida qual vale antes de
  reaplicar.

O coletor automático desse retrato é `scripts/supabase_snapshot/snapshot.py`
(`npm run contexto:supabase`), que publica em `docs/contexto/supabase/` na branch `contexto`. Ele
**exige o secret `SUPABASE_DB_URL`** e, sem ele, o job sai verde sem coletar nada — por isso
`docs/contexto/00-INDEX.md` ainda registra essa pasta como "ainda não existe — o produtor não rodou".

## Como ler `edges.json`

- **`sem_chamador_no_repo`** (e o `sem_chamador` de cada função) significa "sem referência estática em
  `src/`, migrations, outra edge, `e2e/` ou `supabase/config.toml`". **Não é lista de código morto.** A
  maior parte das 20 atuais são **crons de `pg_cron` vivos**, agendados dentro do banco e portanto
  invisíveis para um script que só lê o repositório (`docs/estado/02-backend-edge-functions.md:38-42`
  registra execuções bem-sucedidas de várias), ou endpoints públicos por design (`mcp`, `track-click`,
  `track-open`). Cruze com `docs/estado/02-backend-edge-functions.md` e `docs/ESTADO_ATUAL.md` antes de
  propor deleção de qualquer uma.
- **`segredos_lidos`** lista os nomes lidos via `Deno.env.get` — nunca os valores. Serve para saber quais
  secrets a função exige antes de fazer deploy dela.
- As relações são extraídas estaticamente por `ripgrep`: referência encontrada não prova execução.

## O que NÃO está aqui

O estado do **banco ao vivo** (tabelas, colunas, RLS, funções, triggers, cron, lints do projeto
oficial `pttzwlbidamibjssqiqb`) não é gerado nesta pasta: quem coleta é
`scripts/supabase_snapshot/snapshot.py`, pelo `.github/workflows/contexto.yml`, e o resultado é
publicado em `docs/contexto/supabase/` na branch `contexto`:

```bash
git fetch origin contexto && git show origin/contexto:docs/contexto/00-INDEX.md
```

## Atualização automática

`.github/workflows/inventario-estado-semanal.yml` (segunda, 10:23 UTC) regera e abre PR em
`automation/inventario-estado` **se o conteúdo mudou** — `node scripts/inventario/mudou-conteudo.mjs`
compara o JSON ignorando os carimbos `medido_em`/`gerado_em`, para não abrir PR só por causa da data.
O PR fica aberto para o dono: merge em `main` dispara deploy em produção pela Lovable.
