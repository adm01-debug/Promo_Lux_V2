# ADR-009: Security Baseline (20-warnings)

## Status
Aceito — 2026-07-21


> **Corrigido em 2026-01-02 (E194 / A-177).** A afirmação de que as extensões ficam em `public` está errada: elas ficam no esquema `extensions`. O baseline de segurança continua válido no resto; os números atuais estão em `docs/ESTADO_ATUAL.md`. A decisão original fica como foi escrita.
## Contexto
O Supabase linter reporta 20 warnings de segurança no banco. Auditoria em três passos (Melhoria #1 e #2) reduziu de 28 → 20. Os 20 remanescentes são intencionais e documentados aqui.

## Decisão

### 1) SECURITY DEFINER abertas: só as listadas, com motivo

Revisão de 2026-12-27 (E017), sobre o replay de todas as migrations: `anon` não executa nenhuma; `authenticated` executa 119 (fora as de gatilho). A E018 revogou 9 sem chamador: ficam 110.

Critério para uma função ficar aberta a `authenticated`: a tela a chama por `supabase.rpc`, uma função do servidor a chama com o JWT do usuário, ou uma política de acesso, um padrão de coluna ou um gatilho que roda com o papel do usuário depende dela. Em todos os casos a checagem de papel fica dentro da própria função. Função sem nada disso perde o `EXECUTE`.

Os nomes e o motivo de cada um estão nas listas abaixo; este documento não os repete.

### 2) `pg_net` em schema `public`

Mantido em `public`. Todas as chamadas em cron jobs (webhook-dispatcher, vault-cookie-health, audit-logs-prune, workers) dependem do `search_path` incluir `public`. Nenhuma chamada é qualificada (`net.http_post`). Mover exigiria refactor coordenado e pausar cron produtivo — risco > benefício de 1 warning cosmético.

## Consequências
- **Positivo:** superfície de ataque anônima em SECURITY DEFINER = zero; funções internas (triggers/cron/workers) inacessíveis via API.
- **Positivo:** critérios explícitos para revisão de novas SDs.
- **Negativo:** linter continua reportando 20 warnings — devem ser interpretados como baseline, não como falhas.
- **Guarda:** `scripts/check-security-definer.sh` executa no CI e acusa SD aberta fora das listas (quando reprova e quando só avisa: ver abaixo).

## Listas canônicas
- `anon`: `scripts/sql/security-definer-allowlist.txt` (hoje vazia).
- `authenticated`: `scripts/sql/security-definer-authenticated-baseline.txt` (nome e motivo), repetidos como piso e teto em `scripts/sql/authenticated-required.txt`.

`scripts/check-security-definer.sh` compara as duas com o banco nos dois sentidos, e `scripts/check-function-grants.sh` reprova `SECURITY DEFINER` aberta fora de `authenticated-required.txt`. Função nova: `REVOKE ALL ... FROM PUBLIC, anon, authenticated` na migration, ou entrada nas listas com o motivo. A diferença em `anon` sempre reprova. A de `authenticated` só avisa enquanto a decisão D07 estiver pendente (`TRAVAS_SO_AVISAM: 'true'` no job `db-guards`): a trava acusa, mas não barra a PR nem a `main`. Com a variável em `'false'`, reprova na `main` e no replay; em PR segue aviso no passo que lê produção.

## Referências
- Migrations: `20260721153915_*.sql` (revoke anon), `20260721154002_*.sql` (revoke authenticated).
- Linter docs: https://supabase.com/docs/guides/database/database-linter?lint=0028
