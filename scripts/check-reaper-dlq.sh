#!/usr/bin/env bash
# =============================================================================
# Guarda de comportamento — item morto pelo reaper vai para a fila de erros (A-049)
# =============================================================================
# Executa `scripts/sql/check-reaper-dlq.sql` e propaga o código de saída:
# 0 = as três filas (gmaps, sites, Instagram) gravam na DLQ e fecham o job, e
# webhook, CNPJ e contato travados são destravados (E162),
# != 0 = comportamento mudou (falha o build).
#
# Como o guard dos portões de autenticação, este ESCREVE (cria tarefa travada e
# roda o reaper). Tudo acontece dentro de uma transação que termina em ROLLBACK,
# mas mesmo assim ele recusa banco remoto: o lugar dele é o Postgres descartável
# do replay, nunca a conexão de leitura de produção.
#
# Uso:
#   supabase db start
#   SUPABASE_DB_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres \
#     bash scripts/check-reaper-dlq.sh
# =============================================================================
set -euo pipefail

DB_URL="${SUPABASE_DB_URL:-${DATABASE_URL:-}}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/_db-guard.sh
source "$SCRIPT_DIR/_db-guard.sh"
require_db_url "$DB_URL" "guard da fila de erros do reaper"

if [[ "$DB_URL" != *"@127.0.0.1:"* && "$DB_URL" != *"@localhost:"* ]]; then
  echo "::error::guard da fila de erros do reaper: este guard escreve no banco e so roda em Postgres local/descartavel."
  echo "SUPABASE_DB_URL aponta para um host remoto. Suba um banco efemero (supabase db start)"
  echo "e aponte para 127.0.0.1 — nunca para producao."
  exit 1
fi

echo "▶ Verificando se tarefa morta pelo reaper entra na fila de erros…"
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$SCRIPT_DIR/sql/check-reaper-dlq.sql"
echo "✅ Fila de erros do reaper conforme o esperado."
