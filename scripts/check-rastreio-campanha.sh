#!/usr/bin/env bash
# =============================================================================
# Guarda de comportamento — abertura de e-mail e fim de campanha (E168)
# =============================================================================
# Executa `scripts/sql/check-rastreio-campanha.sql` e propaga o código de saída:
# 0 = abertura repetida não infla a métrica da campanha e campanha concluída não
# volta a ativa; != 0 = comportamento mudou.
#
# ESCREVE dentro de uma transação que termina em ROLLBACK, por isso só aceita
# Postgres local/descartável.
#
# Uso:
#   supabase db start && supabase migration up --local
#   SUPABASE_DB_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres \
#     bash scripts/check-rastreio-campanha.sh
# =============================================================================
set -euo pipefail

DB_URL="${SUPABASE_DB_URL:-${DATABASE_URL:-}}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/_db-guard.sh
source "$SCRIPT_DIR/_db-guard.sh"
require_db_url "$DB_URL" "guard do rastreio de campanha"

if [[ "$DB_URL" != *"@127.0.0.1:"* && "$DB_URL" != *"@localhost:"* ]]; then
  echo "::error::guard do rastreio de campanha: este guard escreve no banco e so roda em Postgres local/descartavel."
  exit 1
fi

echo "▶ Verificando abertura repetida e campanha concluída…"
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$SCRIPT_DIR/sql/check-rastreio-campanha.sql"
echo "✅ Rastreio de campanha conforme o esperado."
