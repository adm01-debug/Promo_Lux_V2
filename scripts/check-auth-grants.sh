#!/usr/bin/env bash
# =============================================================================
# CI Guard -- leitura de `authenticated` em public (A-016, regressao 23/12)
# =============================================================================
# Em 23/12/2026 o app em producao gerou 33 erros `permission denied` em 30
# segundos: `organization_members`, `role_permissions` e a view
# `consentimento_atual` deixaram de ser legiveis por `authenticated` quando o
# ALTER DEFAULT PRIVILEGES de 20261222200000 mudou o default ACL do schema.
# Nenhum guard olhava para este lado: check-anon-grants* so cobre `anon` e
# check-function-grants so cobre EXECUTE de funcao.
#
# Contrato coberto:
#   1) as tabelas de scripts/sql/check-auth-table-select.sql, que sao o que o
#      front consulta direto por PostgREST, precisam ter SELECT;
#   2) as views de scripts/sql/auth-view-select-required.txt precisam existir e
#      ter SELECT (bidirecional: view exigida que sumiu tambem falha).
#
# Fail-closed: no CI a ausencia de SUPABASE_DB_URL FALHA o build.
# =============================================================================
set -euo pipefail

DB_URL="${SUPABASE_DB_URL:-${DATABASE_URL:-}}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/_db-guard.sh
source "$SCRIPT_DIR/_db-guard.sh"
require_db_url "$DB_URL" "guard de leitura do authenticated"

echo "--> Verificando SELECT de authenticated nas tabelas e views exigidas..."

FALTA_TABELA="$(psql "$DB_URL" -At -v ON_ERROR_STOP=1 -f "$SCRIPT_DIR/sql/check-auth-table-select.sql")"
VIEWS_EXIGIDAS="$(grep -vE '^[[:space:]]*(#|$)' "$SCRIPT_DIR/sql/auth-view-select-required.txt" | tr -d '\r' | paste -sd, -)"
FALTA_VIEW="$(psql "$DB_URL" -At -v ON_ERROR_STOP=1 -v views="$VIEWS_EXIGIDAS" -f "$SCRIPT_DIR/sql/check-auth-view-select.sql")"

STATUS=0

if [[ -n "$FALTA_TABELA" ]]; then
  echo "::error::Tabelas de public que authenticated DEIXOU de poder ler (a UI quebra):"
  echo "$FALTA_TABELA" | sed 's/^/  /'
  echo "  Acao: GRANT SELECT ON public.<tabela> TO authenticated; -- a RLS continua sendo o filtro."
  STATUS=1
fi

if [[ -n "$FALTA_VIEW" ]]; then
  echo "::error::Views exigidas para authenticated com problema:"
  echo "$FALTA_VIEW" | sed 's/^/  /'
  echo "  Acao: GRANT SELECT ON public.<view> TO authenticated; (ou remova a view de scripts/sql/auth-view-select-required.txt, se o front deixou de usa-la)."
  STATUS=1
fi

if [[ $STATUS -eq 0 ]]; then
  echo "OK: authenticated le todas as tabelas e views exigidas."
fi

exit $STATUS
