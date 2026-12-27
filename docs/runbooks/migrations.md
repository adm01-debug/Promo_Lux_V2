# Fluxo de Migrações — Supabase Branching e CI

> **Merge na `main` = migration em produção.** Quem aplica é o **Supabase Branching** (integração do Supabase
> com o GitHub), sem passo de aprovação entre o merge e o banco. O job `apply` de
> `.github/workflows/db-migrations.yml` é só o caminho manual de recuperação (`workflow_dispatch`).
> Não mergeie contando que alguém vai aprovar depois. Evidência em `docs/agentes/banco.md`, regra 4.

Este documento é a **única** forma suportada de alterar o schema do banco do
LUX IA. Não existe endpoint HTTP, edge function ou ferramenta MCP que aplique
SQL — e não deve existir: qualquer coisa capaz de rodar DDL remotamente precisa
de privilégio de owner, o que contorna todo o isolamento por RLS/organização do
sistema.

---

## 1. Visão geral

```
 dev local                   Pull Request                        merge na main
─────────────          ─────────────────────────          ─────────────────────────
 supabase migration new  CI: lint → replay efêmero         Supabase Branching aplica
 supabase db diff            → plan (não lê o banco)       a migration nova no banco
 npm run db:verify       Supabase Branching: banco de      de produção
                         prévia com as migrations novas
```

| Gatilho de `db-migrations.yml` | O que acontece                                                        |
| ------------------------------ | --------------------------------------------------------------------- |
| `pull_request`                 | Lint + replay em banco efêmero + `plan` (não lê o alvo, ver 3.3)      |
| `push` em `main`               | Só validação (lint + replay); o job `apply` fica pulado               |
| `schedule`                     | Regera a imagem de replay usada pelos guardas                         |
| `workflow_dispatch`            | Regera a imagem; com ambiente escolhido, `apply` manual (recuperação) |

Workflow: [`.github/workflows/db-migrations.yml`](../../.github/workflows/db-migrations.yml)

---

## 2. O que o `apply` manual exige

O job `apply` usa o GitHub Environment escolhido (`staging` ou `Production`):

| Nome                    | Tipo     | Para que serve                                         |
| ----------------------- | -------- | ------------------------------------------------------ |
| `SUPABASE_ACCESS_TOKEN` | secret   | Autenticar o CLI                                       |
| `SUPABASE_DB_PASSWORD`  | secret   | Senha do banco do projeto daquele ambiente             |
| `SUPABASE_PROJECT_REF`  | variable | Ref do projeto alvo                                    |
| `EXPECTED_PROJECT_REF`  | variable | Trava: `check-migration-target.sh` aborta se não bater |

Se o Environment `Production` tem revisor obrigatório é **NÃO VERIFICADO** a partir do repositório (conferir
em **Settings → Environments**). Essa trava, de qualquer forma, não vale para o caminho do Supabase Branching.

---

## 3. Rotina do desenvolvedor

### 3.0 As duas listas obrigatórias

Todo PR que cria função ou tabela mexe também em **dois arquivos de lista**, senão o CI reprova:

| Lista                                           | Quando atualizar                                     | O que acontece se esquecer                                                                                          |
| ----------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `scripts/sql/security-definer-allowlist.txt`    | toda função `SECURITY DEFINER` executável por `anon` | `check-security-definer.sh` falha; e a lista não pode citar função que já não existe (allowlist zumbi também falha) |
| `scripts/sql/service-role-missing-baseline.txt` | toda tabela nova que fica `service_role`-only        | `check-function-grants.sh` acusa como regressão de grant                                                            |

O exemplo de [`migration-template.md`](migration-template.md) inclui a guarda por papel `has_org_role` — não
use só `is_org_member` quando a operação exigir administração.

### 3.1 Criar uma migration

```bash
# 1. Suba o Supabase local (Docker necessário)
npm run db:start

# 2. Crie o arquivo da migration
npm run db:new -- alterar_status_de_deals

# 3. Escreva o SQL em supabase/migrations/<timestamp>_alterar_status_de_deals.sql

# 4. Aplique localmente e valide
npm run db:reset      # recria o banco do zero com TODAS as migrations
```

Se você preferir mexer no schema pelo Studio local e depois extrair o SQL:

```bash
npm run db:diff -- -f alterar_status_de_deals
```

### 3.2 Validar antes de abrir o PR

```bash
npm run db:lint       # lint estático, não precisa de banco
npm run db:verify     # lint + reset completo em banco limpo
```

### 3.3 Abrir o PR

O CI roda automaticamente:

1. **lint** — nomes, timestamps duplicados, GRANT+RLS obrigatórios, statements proibidos.
2. **shadow** — aplica todas as migrations do zero num Postgres efêmero e checa drift.
3. **plan** — hoje **não lê o banco alvo**: o job não declara Environment nem recebe credencial alguma. As
   guardas saem só com aviso e o passo que listaria o histórico de migrations é sempre pulado
   (`SUPABASE_DB_URL` não chega ao job). Verde aqui não significa que o histórico foi comparado. Não faz
   `db push`.

Fora do workflow, o **Supabase Branching** cria um banco de prévia e aplica nele as migrations novas
(comentário do `supabase[bot]` na PR). O banco de produção não é alterado por uma PR aberta.

Os guardas do job `Database Guards` (`ci.yml`) e o `tipos-do-banco.yml` (`types.ts` x migrations) também rodam.
PR com migration fica **aberta para o dono** (`AGENTS.md`, Fluxo Git).

### 3.4 Merge

Só o dono mergeia PR com migration. No merge, o Supabase Branching aplica em produção os arquivos **novos**
(editar uma migration já aplicada não refaz nada). Depois, confirme o resultado no banco (catálogo, retrato
`docs/contexto/supabase/migrations.md` na branch `contexto` ou uma chamada real): o `success` do workflow não
prova que aplicou, porque ele não aplica.

---

## 4. Regras que o lint impõe

Ver [`scripts/check-migrations.sh`](../scripts/check-migrations.sh).

1. Nome no formato `<14 dígitos>_<slug>.sql` — sempre gerado por `supabase migration new`.
2. Sem timestamps duplicados (quebram a ordenação determinística do CLI).
3. Arquivo não pode estar vazio.
4. Proibido `ALTER DATABASE` (o Supabase rejeita) e DDL nos schemas gerenciados
   `auth`, `storage`, `realtime`, `supabase_functions`, `vault`.
5. Todo `CREATE TABLE` em `public` precisa, **na mesma migration**, de:
   - `GRANT ... ON public.<tabela> TO ...`
   - `ALTER TABLE public.<tabela> ENABLE ROW LEVEL SECURITY`

   Sem o GRANT, o PostgREST devolve _permission denied_ mesmo com RLS correta.
   Sem o RLS, a tabela nasce exposta.

Template mínimo para uma tabela nova, na ordem correta:

```sql
CREATE TABLE public.exemplo (
  id              UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_exemplo_organization_id ON public.exemplo(organization_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.exemplo TO authenticated;
GRANT ALL ON public.exemplo TO service_role;

ALTER TABLE public.exemplo ENABLE ROW LEVEL SECURITY;

-- Uma política por operação, sem FOR ALL: políticas permissivas se somam (OR).
-- Ler: qualquer membro, inclusive viewer.
CREATE POLICY "exemplo_select_org" ON public.exemplo
  FOR SELECT TO authenticated
  USING (public.is_org_member(organization_id, auth.uid()));

-- Criar e alterar: de sdr para cima (viewer fica de fora).
CREATE POLICY "exemplo_insert_org" ON public.exemplo
  FOR INSERT TO authenticated
  WITH CHECK (public.has_org_role(organization_id, auth.uid(), 'sdr'));

CREATE POLICY "exemplo_update_org" ON public.exemplo
  FOR UPDATE TO authenticated
  USING (public.has_org_role(organization_id, auth.uid(), 'sdr'))
  WITH CHECK (public.has_org_role(organization_id, auth.uid(), 'sdr'));

-- Apagar: só admin.
CREATE POLICY "exemplo_delete_admin" ON public.exemplo
  FOR DELETE TO authenticated
  USING (public.has_org_role(organization_id, auth.uid(), 'admin'));
```

O papel mínimo de escrita é decisão de cada tabela; o exemplo completo está em
[`migration-template.md`](migration-template.md).

---

## 5. Runbook de incidentes

### Migration não foi aplicada ou falhou em produção

O Postgres roda cada arquivo em transação, então uma migration que falha não deixa DDL parcial — e **não** é
registrada em `supabase_migrations.schema_migrations`. Passos:

1. Leia o erro no comentário/check do `supabase[bot]` na PR ou nos logs do projeto no painel do Supabase.
2. Corrija numa nova PR (nova migration; editar o arquivo só é seguro se ele não foi registrado em lugar
   nenhum, nem no banco de prévia).
3. Se for preciso reaplicar o que está na `main`, use o `apply` manual (`workflow_dispatch`, ambiente
   `Production`). Não rode `db push` da sua máquina — isso pula as guardas.

### Histórico local e remoto divergiram

```bash
supabase migration list --linked   # compara local × remoto
supabase migration repair --status applied <timestamp>    # marca como aplicada
supabase migration repair --status reverted <timestamp>   # desmarca
```

Use `repair` só quando você tiver certeza do estado real do banco — ele mexe no
registro, não no schema.

### Preciso reverter

O Supabase CLI não tem `down migrations`. Reversão é uma **nova migration**
que desfaz a anterior, passando pelo mesmo fluxo de revisão. Antes de aplicar
DDL destrutivo em produção (`DROP COLUMN`, `DROP TABLE`), exporte os dados
afetados.

---

## 6. O que este fluxo deliberadamente não faz

- **Não expõe SQL arbitrário por HTTP/MCP.** Nenhuma edge function aplica
  migrations. O servidor MCP do app tem apenas ferramentas de leitura,
  parametrizadas e sob o token do usuário (RLS por organização).
- **Não guarda `SUPABASE_SERVICE_ROLE_KEY` nem a URL direta do banco no
  repositório.** Credenciais ficam em secrets do GitHub, nunca em arquivo versionado.
- **Não tem aprovação entre o merge e o banco.** A revisão acontece antes: a PR com migration é do dono.
