#!/usr/bin/env bash
# =============================================================================
# Guarda de comportamento — calculo de metas e do ranking (A-125)
# =============================================================================
# Executa `scripts/sql/check-metas-ranking.sql` e propaga o codigo de saida. O guard semeia
# dados (e desfaz com ROLLBACK), entao so roda em Postgres local/descartavel.
# Na CI ele entra pelo \ir no fim de `scripts/sql/check-auth-gates.sql`.
#
# Uso:
#   supabase db start
#   SUPABASE_DB_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres \
#     bash scripts/check-metas-ranking.sh
# =============================================================================
set -euo pipefail

DB_URL="${SUPABASE_DB_URL:-${DATABASE_URL:-}}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/_db-guard.sh
source "$SCRIPT_DIR/_db-guard.sh"
require_db_url "$DB_URL" "guard de metas e ranking"

if [[ "$DB_URL" != *"@127.0.0.1:"* && "$DB_URL" != *"@localhost:"* ]]; then
  echo "::error::guard de metas e ranking: este guard escreve no banco e so roda em Postgres local/descartavel."
  exit 1
fi

psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$SCRIPT_DIR/sql/check-metas-ranking.sql"
echo "✅ Metas e ranking conforme o esperado."
