#!/usr/bin/env bash
# =============================================================================
# CI Guard — SECURITY DEFINER anti-regression (Rodada #24 hardening)
# =============================================================================
# Bidirecional:
#   1) Falha se o banco expõe a anon uma função SECURITY DEFINER que NÃO está em
#      scripts/sql/security-definer-allowlist.txt. O critério é anon (execução
#      SEM LOGIN), e não anon/authenticated: 107 das 178 funções SECURITY
#      DEFINER são executáveis por authenticated por default do PostgreSQL, e
#      listar todas transformaria a allowlist em ruído.
#   2) Falha se a allowlist contém uma função que já não é mais exposta
#      (evita "allowlist zumbi" que mascara futuras exposições acidentais).
#
# Ver: docs/adr/009-security-baseline.md e docs/adr/018-round24-operational-depth.md
# =============================================================================
set -euo pipefail

DB_URL="${SUPABASE_DB_URL:-${DATABASE_URL:-}}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/_db-guard.sh
source "$SCRIPT_DIR/_db-guard.sh"
require_db_url "$DB_URL" "guard de SECURITY DEFINER"
ALLOWLIST="$SCRIPT_DIR/sql/security-definer-allowlist.txt"

if [[ ! -f "$ALLOWLIST" ]]; then
  echo "::error::Allowlist não encontrada: $ALLOWLIST"
  exit 1
fi

echo "▶ Verificando SECURITY DEFINER expostas em public…"

EXPOSED=$(psql "$DB_URL" -At -v ON_ERROR_STOP=1 <<'SQL'
SELECT p.proname
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.prosecdef = true
  AND has_function_privilege('anon', p.oid, 'EXECUTE')
ORDER BY p.proname;
SQL
)

ALLOWED=$(grep -vE "^\s*(#|$)" "$ALLOWLIST" | sort -u || true)
# Lista vazia = contrato "nenhuma exposta". `echo ""` gera uma linha em branco e
# faria comm acusar exposição/zumbi inexistente.
EXPOSED_SORTED=$(printf '%s\n' "$EXPOSED" | grep -vE '^\s*$' | sort -u || true)

DRIFT_NEW=$(comm -23 <(printf '%s\n' "$EXPOSED_SORTED") <(printf '%s\n' "$ALLOWED"))
DRIFT_STALE=$(comm -13 <(printf '%s\n' "$EXPOSED_SORTED") <(printf '%s\n' "$ALLOWED"))

STATUS=0
if [[ -n "$DRIFT_NEW" ]]; then
  echo "::error::SECURITY DEFINER expostas fora da allowlist:"
  echo "$DRIFT_NEW" | sed 's/^/  + /'
  echo "  Ação: revogue EXECUTE ou adicione à allowlist com justificativa."
  STATUS=1
fi

if [[ -n "$DRIFT_STALE" ]]; then
  echo "::error::Entradas zumbis na allowlist (não mais expostas no banco):"
  echo "$DRIFT_STALE" | sed 's/^/  - /'
  echo "  Ação: remova de scripts/sql/security-definer-allowlist.txt."
  STATUS=1
fi

if [[ $STATUS -eq 0 ]]; then
  echo "✅ Allowlist SECURITY DEFINER em sincronia com o banco."
fi

exit $STATUS
