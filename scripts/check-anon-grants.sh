#!/usr/bin/env bash
# =============================================================================
# CI Guard -- escrita de `anon` em tabelas de `public` (etapa 023)
# =============================================================================
# O guard irmao `check-anon-grants-view.sh` cobre funcoes SECURITY DEFINER.
# Tabelas ficaram sem guarda e, em 2026-12-04, `anon` tinha INSERT/UPDATE/DELETE
# em 95 tabelas de producao (285 privilegios), incluindo `auth_rate_limits`,
# cuja unica policy liberava tudo para `public`. Este guard fecha o flanco:
#
#   1) `anon` NAO escreve em nenhuma tabela de `public` (contrato duro);
#   2) o conjunto de tabelas legiveis por `anon` e EXATAMENTE
#      scripts/sql/anon-table-select-baseline.txt (bidirecional): tabela nova
#      legivel sem login falha, e entrada que deixou de ser legivel tambem.
#
# Fail-closed: no CI a ausencia de SUPABASE_DB_URL FALHA o build.
# =============================================================================
set -euo pipefail

DB_URL="${SUPABASE_DB_URL:-${DATABASE_URL:-}}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/_db-guard.sh
source "$SCRIPT_DIR/_db-guard.sh"
require_db_url "$DB_URL" "guard de grants de tabela do anon"
BASELINE="$SCRIPT_DIR/sql/anon-table-select-baseline.txt"

if [[ ! -f "$BASELINE" ]]; then
  echo "::error::Baseline nao encontrada: $BASELINE"
  exit 1
fi

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

echo "--> Verificando escrita de anon em tabelas de public..."

if ! psql "$DB_URL" -At -v ON_ERROR_STOP=1 -f "$SCRIPT_DIR/sql/check-anon-table-grants.sql" \
  > "$WORK/escrita" 2> "$WORK/err"; then
  echo "::error::Nao foi possivel consultar os grants de tabela de public:"
  sed 's/^/  /' "$WORK/err"
  exit 1
fi
sed '/^$/d' "$WORK/escrita" | tr -d '\r' | sort -u > "$WORK/escrita.ord"

STATUS=0
if [[ -s "$WORK/escrita.ord" ]]; then
  echo "::error::anon com privilegio de escrita em tabela de public:"
  sed 's/^/  + /' "$WORK/escrita.ord"
  echo "  Acao: REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.<tabela> FROM anon;"
  echo "  O front grava pela sessao autenticada; backend e edges usam service_role."
  STATUS=1
fi

if ! psql "$DB_URL" -At -v ON_ERROR_STOP=1 -f "$SCRIPT_DIR/sql/check-anon-table-select.sql" \
  > "$WORK/select" 2> "$WORK/err2"; then
  echo "::error::Nao foi possivel consultar as tabelas legiveis por anon:"
  sed 's/^/  /' "$WORK/err2"
  exit 1
fi
sed '/^$/d' "$WORK/select" | tr -d '\r' | sort -u > "$WORK/select.ord"
# `|| true`: com a baseline sem nenhuma entrada rigida (A-016 — nenhuma tabela
# deve ser legivel por anon) o grep nao acha linha e sai 1, o que mataria o guard
# pelo `pipefail`.
{ grep -vE '^[[:space:]]*(#|$)' "$BASELINE" || true; } | tr -d '\r' | sed 's/[[:space:]]*$//' > "$WORK/linhas"
# Entrada com `~` esta EM TRANSICAO: a migration que revoga ja esta na branch mas
# ainda nao foi aplicada em producao (DDL so entra no merge, pelo Supabase
# Branching). Nos dois sentidos ela e tolerada — legivel ainda ou ja revogada —
# para o check obrigatorio nao ficar vermelho so por causa da ordem dos fatos.
# Depois que producao aplicar, apague a linha.
{ grep -v '^~' "$WORK/linhas" || true; } | sort -u > "$WORK/allowed"
{ grep '^~' "$WORK/linhas" || true; } | sed 's/^~//' | sort -u > "$WORK/transicao"
sort -u "$WORK/allowed" "$WORK/transicao" > "$WORK/tolerado"

comm -13 "$WORK/tolerado" "$WORK/select.ord" > "$WORK/extra"
if [[ -s "$WORK/extra" ]]; then
  echo "::error::Tabelas legiveis por anon fora do baseline (exposicao nova):"
  sed 's/^/  + /' "$WORK/extra"
  echo "  Acao: REVOKE SELECT ON TABLE public.<tabela> FROM anon; ou registre no baseline."
  STATUS=1
fi

comm -23 "$WORK/allowed" "$WORK/select.ord" > "$WORK/missing"
if [[ -s "$WORK/missing" ]]; then
  echo "::error::Entradas do baseline que anon ja nao le (baseline desatualizada):"
  sed 's/^/  - /' "$WORK/missing"
  echo "  Acao: remova a entrada do baseline (encolher e permitido, mentir nao)."
  STATUS=1
fi

if [[ $STATUS -eq 0 ]]; then
  PENDENTES="$(comm -12 "$WORK/transicao" "$WORK/select.ord" | wc -l | tr -d ' ')"
  echo "OK: anon sem escrita em public; $(wc -l < "$WORK/select.ord" | tr -d ' ') tabelas legiveis, todas no baseline (${PENDENTES} ainda em transicao: revogacao na branch, aguardando o merge)."
fi

# A tolerancia acima e' de PR: o banco de PR ainda nao recebeu as migrations
# deste PR (DDL so entra no merge, pelo Supabase Branching). Em push/schedule
# o codigo novo JA esta no banco, entao desvio e' regressao real -- o mesmo
# contrato de scripts/check-function-grants.sh. Sem isso, o `continue-on-error`
# do job tornava este guard cego exatamente depois do merge.
if [[ $STATUS -ne 0 && "${GITHUB_EVENT_NAME:-}" != "pull_request" ]]; then
  echo "::error::Desvio de grants do anon em ${GITHUB_EVENT_NAME:-local}: o merge ja ocorreu, este guard nao tolera transicao."
fi

exit $STATUS
