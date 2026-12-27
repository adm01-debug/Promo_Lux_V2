# ADR-008: Política de Soft Delete e Retenção de Dados

## Status
Aceito e Implementado


> **Corrigido em 2026-01-02 (E194 / A-177).** As afirmações abaixo sobre extensões em `public` estavam erradas: as extensões instaladas ficam em `extensions` (`pgcrypto`, `pg_trgm`, `pg_stat_statements`, `uuid-ossp`, `unaccent`, `pg_cron`, `pg_net`, `pgjwt`), não em `public`. O retrato medido está em `docs/DATA_DICTIONARY.md` (seção “Retrato de 2026-01-02”) e em `docs/12-auditoria-exaustiva-*.md`. A decisão original fica como foi escrita.
## Contexto
A exclusão acidental de dados críticos (leads, deals, campanhas) por usuários pode causar prejuízos operacionais. Além disso, a manutenção de logs e históricos é necessária para auditoria e conformidade.

## Decisão
Adotar uma política híbrida de deleção:

1. **Soft Delete (Padrão para Negócio)**:
   - Tabelas como `companies`, `deals`, `campaigns` e `workflows` devem utilizar a coluna `deleted_at`.
   - Registros "deletados" permanecem no banco por 30 dias antes de expurgo permanente.
   - Queries via `withOrg` filtram registros onde `deleted_at IS NULL` por padrão. DELETE é convertido em soft delete; a UI de Lixeira (`RecycleBinView`) permite restaurar ou excluir permanentemente. Expurgo automático (30 dias) via cron + edge function `purge-soft-deleted`.
   - **Vínculo morto não dá permissão (A-015, 17/12/2026):** desde a A-008 as policies de escrita de
     `companies`, `stakeholders`, `deals`, `campaigns`, `workflows` e `scrape_jobs` chamam
     `has_permission`, que lia `organization_members` sem filtrar `deleted_at`/`scim_active` — quem
     estava com o vínculo na lixeira continuava gravando, mesmo sem enxergar nada (o SELECT usa
     `is_org_member`, que já filtrava). Corrigido em
     `20261217230600_vinculo_desprovisionado_nao_conta_a015.sql`, com guard no bloco 17 de
     `scripts/sql/check-auth-gates.sql`. Função nova que leia vínculo nasce com o filtro.
   - **Regra de RLS que não pode ser esquecida (A-228, 17/12/2026):** como o soft delete é um
     UPDATE, o PostgreSQL exige que a linha resultante continue visível por alguma policy de
     SELECT da tabela. Com apenas a policy de leitura que filtra `deleted_at IS NULL`, o banco
     recusa a própria exclusão ("new row violates row-level security policy") e o botão
     "Excluir" não exclui nada. Por isso cada tabela com lixeira tem também uma policy de
     leitura `deleted_at IS NOT NULL` restrita a quem pode excluir aquele registro
     (`20261217220000_exclusao_pela_api_volta_a_funcionar_a228.sql`); o guard
     `npm run test:auth-gates` (bloco 12) executa a exclusão para impedir a regressão.

2. **Hard Delete (Técnico/Segurança)**:
   - Tabelas de configuração técnica (`api_keys`, `webhook_deliveries`) utilizam deleção física imediata.
   - Dados de organizações deletadas (via cascata) são removidos fisicamente.

3. **Arquivamento de Logs**:
   - `api_request_logs` são mantidos por 90 dias.
   - `audit_logs` (trilha de auditoria de quem fez o quê) são mantidos por **5 anos** (1.827 dias) — decisão de negócio de 25/11/2026: o registro tem uso legal e não pode ser truncado em 90/180 dias. Expurgo automático pelo job `daily-log-retention` (`prune_audit_logs(1827)`).
   - Após o prazo de cada tabela, os registros detalhados são removidos (hard delete).

## Consequências
- **Positivo**: Capacidade de recuperação de desastres causados por erro humano.
- **Positivo**: Melhor performance do banco ao manter tabelas de log sob controle.
- **Negativo**: Lógica de queries ligeiramente mais complexa (necessidade de lidar com `deleted_at`).
