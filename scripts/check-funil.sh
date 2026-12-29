#!/usr/bin/env bash
# =============================================================================
# Guarda de comportamento — regras do funil e numeros do painel (Q04-J5)
# =============================================================================
# Executa `scripts/sql/check-funil.sql` e propaga o codigo de saida. O guard semeia
# dados (e desfaz com ROLLBACK), entao so roda em Postgres local/descartavel.
# Na CI ele entra pelo \ir no fim de `scripts/sql/check-auth-gates.sql`.
#
# Uso:
#   supabase db start
#   SUPABASE_DB_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres \
#     bash scripts/check-funil.sh
# =============================================================================
set -euo pipefail

DB_URL="${SUPABASE_DB_URL:-${DATABASE_URL:-}}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/_db-guard.sh
source "$SCRIPT_DIR/_db-guard.sh"
require_db_url "$DB_URL" "guard do funil"

if [[ "$DB_URL" != *"@127.0.0.1:"* && "$DB_URL" != *"@localhost:"* ]]; then
  echo "::error::guard do funil: este guard escreve no banco e so roda em Postgres local/descartavel."
  exit 1
fi

psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$SCRIPT_DIR/sql/check-funil.sql"
echo "✅ Funil e painel conforme o esperado."
