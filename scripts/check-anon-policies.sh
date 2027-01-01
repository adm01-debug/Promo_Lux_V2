#!/usr/bin/env bash
# =============================================================================
# CI Guard -- policies de RLS que liberam leitura para `anon` (E171)
# =============================================================================
# Irmao do `check-anon-grants.sh`: aquele olha GRANT de tabela; este olha a
# policy. Uma policy `FOR SELECT TO anon USING (true)` (ou `TO public`) em
# tabela de `public` e exposicao de leitura para quem nao tem login — mesmo
# que hoje o GRANT SELECT nao exista, o proximo GRANT ligaria a torneira.
#
# Fail-closed: no CI a ausencia de SUPABASE_DB_URL FALHA o build.
# =============================================================================
set -euo pipefail

DB_URL="${SUPABASE_DB_URL:-${DATABASE_URL:-}}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/_db-guard.sh
source "$SCRIPT_DIR/_db-guard.sh"
require_db_url "$DB_URL" "guard de policies de leitura do anon"

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

echo "--> Verificando policies de leitura abertas para anon em public..."

if ! psql "$DB_URL" -At -v ON_ERROR_STOP=1 -f "$SCRIPT_DIR/sql/check-anon-read-policies.sql" \
  > "$WORK/pol" 2> "$WORK/err"; then
  echo "::error::Nao foi possivel consultar as policies de public:"
  sed 's/^/  /' "$WORK/err"
  exit 1
fi
sed '/^$/d' "$WORK/pol" | tr -d '\r' | sort -u > "$WORK/pol.ord"

if [[ -s "$WORK/pol.ord" ]]; then
  echo "::error::Policy de RLS liberando leitura para anon em public:"
  sed 's/^/  + /' "$WORK/pol.ord"
  echo "  Acao: apague a policy ou restrinja-a a TO authenticated com filtro por organizacao."
  exit 1
fi

echo "OK: nenhuma policy de leitura aberta para anon em public."
