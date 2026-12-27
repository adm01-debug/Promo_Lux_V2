#!/usr/bin/env bash
# =============================================================================
# CI Guard — SECURITY DEFINER anti-regression (Rodada #24 hardening)
# =============================================================================
# Bidirecional, para os dois papeis que entram pela API:
#   anon (execucao SEM LOGIN)  x scripts/sql/security-definer-allowlist.txt
#   authenticated (nao-gatilho) x scripts/sql/security-definer-authenticated-baseline.txt
# Falha quando ha funcao SECURITY DEFINER exposta fora da lista e quando a lista
# tem nome que nao esta mais exposto (lista zumbi mascara regressao futura). Na
# lista de authenticated cada linha precisa de motivo depois de '#'.
#
# A parte de authenticated so avisa enquanto TRAVAS_SO_AVISAM=true (decisao D07
# pendente) e em pull_request; a parte de anon sempre reprova.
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
AUTH_BASELINE="$SCRIPT_DIR/sql/security-definer-authenticated-baseline.txt"

for f in "$ALLOWLIST" "$AUTH_BASELINE"; do
  if [[ ! -f "$f" ]]; then
    echo "::error::Allowlist não encontrada: $f"
    exit 1
  fi
done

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
  echo "✅ Allowlist SECURITY DEFINER (anon) em sincronia com o banco."
fi

# --- authenticated -----------------------------------------------------------
EXPOSED_AUTH=$(psql "$DB_URL" -At -v ON_ERROR_STOP=1 <<'SQL'
SELECT p.proname
FROM pg_proc p
WHERE p.pronamespace = 'public'::regnamespace
  AND p.prosecdef
  AND p.prorettype <> 'trigger'::regtype
  AND has_function_privilege('authenticated', p.oid, 'EXECUTE');
SQL
)

# D07: trava nova nao barra a main. Em PR, alem disso, o banco lido e' producao,
# que ainda nao recebeu as migrations do proprio PR.
NIVEL=error
if [[ "${GITHUB_EVENT_NAME:-}" == "pull_request" || "${TRAVAS_SO_AVISAM:-}" == "true" ]]; then
  NIVEL=warning
fi

SEM_MOTIVO=$(grep -vE '^[[:space:]]*(#|$)' "$AUTH_BASELINE" | grep -vE '#[[:space:]]*[^[:space:]]' || true)
ALLOWED_AUTH=$(sed -E 's/[[:space:]]*#.*$//' "$AUTH_BASELINE" | grep -vE '^[[:space:]]*$' | sort -u || true)
EXPOSED_AUTH=$(printf '%s\n' "$EXPOSED_AUTH" | grep -vE '^\s*$' | sort -u || true)

AUTH_NEW=$(comm -23 <(printf '%s\n' "$EXPOSED_AUTH") <(printf '%s\n' "$ALLOWED_AUTH"))
AUTH_STALE=$(comm -13 <(printf '%s\n' "$EXPOSED_AUTH") <(printf '%s\n' "$ALLOWED_AUTH"))

AUTH_STATUS=0
if [[ -n "$SEM_MOTIVO" ]]; then
  echo "::${NIVEL}::Linhas sem motivo em scripts/sql/security-definer-authenticated-baseline.txt:"
  echo "$SEM_MOTIVO" | sed 's/^/  /'
  AUTH_STATUS=1
  # Arquivo do repositorio: em PR reprova (nao depende do banco), salvo D07.
  [[ "${TRAVAS_SO_AVISAM:-}" == "true" ]] || STATUS=1
fi

if [[ -n "$AUTH_NEW" ]]; then
  echo "::${NIVEL}::SECURITY DEFINER abertas a authenticated fora da lista:"
  echo "$AUTH_NEW" | sed 's/^/  + /'
  echo "  Ação: revogue EXECUTE ou registre em security-definer-authenticated-baseline.txt com o motivo."
  AUTH_STATUS=1
  [[ "$NIVEL" == error ]] && STATUS=1
fi

if [[ -n "$AUTH_STALE" ]]; then
  echo "::${NIVEL}::Entradas zumbis na lista de authenticated (não mais abertas no banco):"
  echo "$AUTH_STALE" | sed 's/^/  - /'
  echo "  Ação: remova de scripts/sql/security-definer-authenticated-baseline.txt."
  AUTH_STATUS=1
  [[ "$NIVEL" == error ]] && STATUS=1
fi

if [[ $AUTH_STATUS -eq 0 ]]; then
  echo "✅ Lista SECURITY DEFINER de authenticated em sincronia com o banco ($(printf '%s\n' "$EXPOSED_AUTH" | grep -c .) funções)."
fi

exit $STATUS
