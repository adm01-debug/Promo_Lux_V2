#!/usr/bin/env bash
# =============================================================================
# Guarda de comportamento — perfil ideal e limite de lead qualificado (E167)
# =============================================================================
# Executa `scripts/sql/check-perfil-ideal.sql` e propaga o código de saída:
# 0 = um perfil ativo por organização e o painel conta como qualificado a partir
# de ipc_qualified_threshold(); != 0 = comportamento mudou.
#
# ESCREVE dentro de uma transação que termina em ROLLBACK, por isso só aceita
# Postgres local/descartável.
#
# Uso:
#   supabase db start && supabase migration up --local
#   SUPABASE_DB_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres \
#     bash scripts/check-perfil-ideal.sh
# =============================================================================
set -euo pipefail

DB_URL="${SUPABASE_DB_URL:-${DATABASE_URL:-}}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/_db-guard.sh
source "$SCRIPT_DIR/_db-guard.sh"
require_db_url "$DB_URL" "guard do perfil ideal"

if [[ "$DB_URL" != *"@127.0.0.1:"* && "$DB_URL" != *"@localhost:"* ]]; then
  echo "::error::guard do perfil ideal: este guard escreve no banco e so roda em Postgres local/descartavel."
  exit 1
fi

echo "▶ Verificando troca de perfil ideal e limite de lead qualificado…"
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$SCRIPT_DIR/sql/check-perfil-ideal.sql"
echo "✅ Perfil ideal conforme o esperado."
