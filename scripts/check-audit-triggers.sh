#!/usr/bin/env bash
# =============================================================================
# CI Guard — Integridade dos gatilhos de auditoria
# =============================================================================
# Executa `scripts/sql/check-audit-triggers.sql` contra o banco e propaga o
# código de saída: 0 = topologia OK, != 0 = drift detectado (falha o build).
#
# Requer uma connection string em SUPABASE_DB_URL (ou DATABASE_URL).
# Configure como secret no repositório: Settings → Secrets → Actions.
# =============================================================================
set -euo pipefail

DB_URL="${SUPABASE_DB_URL:-${DATABASE_URL:-}}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/_db-guard.sh
source "$SCRIPT_DIR/_db-guard.sh"
require_db_url "$DB_URL" "guard de auditoria"

echo "▶ Verificando integridade dos gatilhos de auditoria…"
# Em PR a lista esperada pode citar tabela cujo gatilho nasce numa migration do
# proprio PR, e o banco de PR ainda nao a recebeu (DDL entra no merge). Ali o
# desvio e' informativo. Em push/schedule o codigo novo JA esta no banco: o
# mesmo desvio e' drift real e reprova -- contrato de check-function-grants.sh.
STATUS=0
if ! psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$SCRIPT_DIR/sql/check-audit-triggers.sql"; then
  STATUS=$?
fi
if [[ $STATUS -eq 0 ]]; then
  echo "OK: gatilhos de auditoria conforme o esperado."
elif [[ "${GITHUB_EVENT_NAME:-}" == "pull_request" ]]; then
  echo "::notice::Gatilhos ausentes ainda nascem nas migrations deste PR; em push/schedule o guard reprova."
  exit 0
fi
exit $STATUS
