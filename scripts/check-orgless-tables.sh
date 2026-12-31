#!/usr/bin/env bash
# =============================================================================
# CI Guard -- Nenhum dado novo fica orfao (E022 / A-024)
# =============================================================================
# Toda tabela de public com coluna organization_id deve te-la NOT NULL, exceto
# as excecoes legitimas versionadas em scripts/sql/orgless-permitidas.txt.
#
# A comparacao e bidirecional, igual ao guard de grants:
#   - falha quando aparece coluna opcional NOVA fora do baseline;
#   - falha quando uma linha do baseline virou zumbi (a tabela ja esta NOT NULL),
#     para a lista nao mentir no futuro.
#
# Requer connection string em SUPABASE_DB_URL (ou DATABASE_URL).
# Fail-closed nos eventos push/schedule/workflow_dispatch; em pull_request e na
# maquina local apenas avisa (o secret nao existe em PR).
# =============================================================================
set -euo pipefail

DB_URL="${SUPABASE_DB_URL:-${DATABASE_URL:-}}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/_db-guard.sh
source "$SCRIPT_DIR/_db-guard.sh"
require_db_url "$DB_URL" "guard de registro orfao (E022)"

BASELINE="$SCRIPT_DIR/sql/orgless-permitidas.txt"
if [[ ! -f "$BASELINE" ]]; then
  echo "::error::Baseline nao encontrado: $BASELINE"
  exit 1
fi

# Coluna sem NOT NULL so conta como orfa quando tambem nao tem DEFAULT: a E022
# protege a gravacao com DEFAULT public.default_org_for_current_user(), que
# impede a linha de nascer sem empresa dona tanto quanto o NOT NULL.
ATUAL="$(psql "$DB_URL" -XAtq -v ON_ERROR_STOP=1 -c "
  select c.relname
    from pg_attribute a
    join pg_class c on c.oid = a.attrelid
    join pg_namespace n on n.oid = c.relnamespace
    left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
   where n.nspname = 'public'
     and c.relkind = 'r'
     and a.attname = 'organization_id'
     and a.attnum > 0
     and not a.attisdropped
     and not a.attnotnull
     and d.adbin is null
   order by c.relname collate \"C\";")"

NOVAS="$(comm -13 <(sort "$BASELINE") <(printf '%s\n' "$ATUAL" | sed '/^$/d' | sort))"
ZUMBIS="$(comm -23 <(sort "$BASELINE") <(printf '%s\n' "$ATUAL" | sed '/^$/d' | sort))"

falhou=0

if [[ -n "$NOVAS" ]]; then
  echo "::error::Tabela(s) com organization_id opcional e sem excecao documentada (E022):"
  printf '  %s\n' $NOVAS
  echo "  Corrija com ALTER COLUMN organization_id SET NOT NULL, ou documente a excecao"
  echo "  com COMMENT ON COLUMN e acrescente em $BASELINE."
  falhou=1
fi

if [[ -n "$ZUMBIS" ]]; then
  echo "::error::Excecao no baseline que nao existe mais (a coluna ja esta NOT NULL):"
  printf '  %s\n' $ZUMBIS
  echo "  Remova a linha de $BASELINE para a lista nao mentir."
  falhou=1
fi

if [[ "$falhou" -eq 0 ]]; then
  echo "OK: $(printf '%s\n' "$ATUAL" | sed '/^$/d' | wc -l) excecao(oes) documentada(s), nenhuma tabela orfa nova."
fi

exit "$falhou"
