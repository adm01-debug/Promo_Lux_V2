#!/usr/bin/env bash
# =============================================================================
# CI Guard -- visao de public que roda como o dono (E124 / A-123)
# =============================================================================
# Visao sem `security_invoker = true` executa com o privilegio do dono e ignora
# a RLS das tabelas base (lint `security_definer_view` do Supabase). Falha se:
#   1) existe visao assim fora de
#      scripts/sql/view-security-definer-allowlist.txt;
#   2) a allowlist lista visao que o banco ja nao confirma (allowlist zumbi).
#
# Fail-closed: no CI a ausencia de SUPABASE_DB_URL FALHA o build.
# =============================================================================
set -euo pipefail

DB_URL="${SUPABASE_DB_URL:-${DATABASE_URL:-}}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/_db-guard.sh
source "$SCRIPT_DIR/_db-guard.sh"
require_db_url "$DB_URL" "guard de visao que roda como dono"
ALLOWLIST="$SCRIPT_DIR/sql/view-security-definer-allowlist.txt"

if [[ ! -f "$ALLOWLIST" ]]; then
  echo "::error::Allowlist nao encontrada: $ALLOWLIST"
  exit 1
fi

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

echo "--> Verificando visoes de public sem security_invoker..."

if ! psql "$DB_URL" -At -v ON_ERROR_STOP=1 -f "$SCRIPT_DIR/sql/check-view-security-definer.sql" \
  > "$WORK/banco" 2> "$WORK/err"; then
  echo "::error::Nao foi possivel consultar as visoes de public:"
  sed 's/^/  /' "$WORK/err"
  exit 1
fi
sed '/^$/d' "$WORK/banco" | tr -d '\r' | sort -u > "$WORK/banco.ord"

# Tira motivo (depois de #), espacos e linhas vazias.
sed 's/#.*//' "$ALLOWLIST" | tr -d ' \t\r' | sed '/^$/d' > "$WORK/linhas"
{ grep -v '^~' "$WORK/linhas" || true; } | sort -u > "$WORK/allowed"
sed 's/^~//' "$WORK/linhas" | sort -u > "$WORK/tolerado"

STATUS=0

comm -13 "$WORK/tolerado" "$WORK/banco.ord" > "$WORK/extra"
if [[ -s "$WORK/extra" ]]; then
  echo "::error::Visoes de public que rodam como o dono e estao fora da allowlist:"
  sed 's/^/  + /' "$WORK/extra"
  echo "  Acao: ALTER VIEW public.<visao> SET (security_invoker = true); ou registre em"
  echo "  scripts/sql/view-security-definer-allowlist.txt com o motivo."
  STATUS=1
fi

comm -23 "$WORK/allowed" "$WORK/banco.ord" > "$WORK/missing"
if [[ -s "$WORK/missing" ]]; then
  echo "::error::Entradas da allowlist que o banco ja nao confirma:"
  sed 's/^/  - /' "$WORK/missing"
  echo "  Acao: remova a linha de scripts/sql/view-security-definer-allowlist.txt."
  STATUS=1
fi

if [[ $STATUS -eq 0 ]]; then
  echo "OK: $(wc -l < "$WORK/banco.ord" | tr -d ' ') visoes de public rodam como o dono, todas na allowlist."
fi

# E022/A-024: tabela que nasce sem empresa dona escapa da RLS por organizacao.
# Roda daqui (mesmo job db-guards) para nao precisar mexer no ci.yml.
if ! bash "$(dirname "$0")/check-orgless-tables.sh"; then
  STATUS=1
fi

exit $STATUS
