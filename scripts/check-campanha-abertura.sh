#!/usr/bin/env bash
# =============================================================================
# Guarda de comportamento — abertura unica e transicao de campanha (E168)
# =============================================================================
# Executa `scripts/sql/check-campanha-abertura.sql` e propaga o codigo de saida.
# O guard semeia organizacoes e perfis (e desfaz com ROLLBACK), entao so roda
# em Postgres local/descartavel.
#
# Uso:
#   supabase db start
#   SUPABASE_DB_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres \
#     bash scripts/check-campanha-abertura.sh
# =============================================================================
set -euo pipefail

DB_URL="${SUPABASE_DB_URL:-${DATABASE_URL:-}}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/_db-guard.sh
source "$SCRIPT_DIR/_db-guard.sh"
require_db_url "$DB_URL" "guard de campanha"

if [[ "$DB_URL" != *"@127.0.0.1:"* && "$DB_URL" != *"@localhost:"* ]]; then
  echo "::error::guard de campanha: este guard escreve no banco e so roda em Postgres local/descartavel."
  exit 1
fi

psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$SCRIPT_DIR/sql/check-campanha-abertura.sql"
echo "✅ Abertura unica e transicao de campanha conforme o esperado."
