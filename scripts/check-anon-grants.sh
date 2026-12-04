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
grep -vE '^[[:space:]]*(#|$)' "$BASELINE" | tr -d '\r' | sort -u > "$WORK/allowed"

comm -13 "$WORK/allowed" "$WORK/select.ord" > "$WORK/extra"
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
  echo "OK: anon sem escrita em public; $(wc -l < "$WORK/select.ord" | tr -d ' ') tabelas legiveis, todas no baseline."
fi

exit $STATUS
