#!/usr/bin/env bash
# =============================================================================
# Guarda de comportamento — portões de autenticação (A-131)
# =============================================================================
# Executa `scripts/sql/check-auth-gates.sql` e propaga o código de saída:
# 0 = limite de login e segundo fator se comportam como o esperado,
# != 0 = comportamento mudou (falha o build).
#
# Ao contrário dos outros guards de banco, este ESCREVE (conta tentativas, liga
# e desliga a flag `require_admin_mfa`). Tudo acontece dentro de uma transação
# que termina em ROLLBACK, mas mesmo assim ele recusa um banco remoto: o lugar
# dele é o Postgres descartável do replay (`supabase db start`), não a conexão
# de leitura de produção usada pelo job "Database Guards".
#
# Pelo mesmo motivo (escrevem e desfazem), rodam aqui também as provas de LGPD
# (`scripts/sql/check-dsar-erasure.sql`, A-124), da página pública /status
# (`supabase/tests/status_page_incidente_publico.sql`) e da matriz de permissões
# por papel (`supabase/tests/e124_matriz_por_papel.sql`, E124).
#
# Uso:
#   supabase db start
#   SUPABASE_DB_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres \
#     bash scripts/check-auth-gates.sh
# =============================================================================
set -euo pipefail

DB_URL="${SUPABASE_DB_URL:-${DATABASE_URL:-}}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/_db-guard.sh
source "$SCRIPT_DIR/_db-guard.sh"
require_db_url "$DB_URL" "guard dos portoes de autenticacao"

if [[ "$DB_URL" != *"@127.0.0.1:"* && "$DB_URL" != *"@localhost:"* ]]; then
  echo "::error::guard dos portoes de autenticacao: este guard escreve no banco e so roda em Postgres local/descartavel."
  echo "SUPABASE_DB_URL aponta para um host remoto. Suba um banco efemero (supabase db start)"
  echo "e aponte para 127.0.0.1 — nunca para producao."
  exit 1
fi

echo "▶ Verificando limite de tentativas de login e segundo fator de admin…"
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$SCRIPT_DIR/sql/check-auth-gates.sql"
echo "✅ Portões de autenticação conforme o esperado."

echo "▶ Verificando exportação e exclusão de dados do titular (LGPD)…"
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$SCRIPT_DIR/sql/check-dsar-erasure.sql"
echo "✅ Exportação e exclusão LGPD conforme o esperado."

echo "▶ Verificando que incidente interno não vaza na página pública /status…"
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$SCRIPT_DIR/../supabase/tests/status_page_incidente_publico.sql"
echo "✅ Página pública /status conforme o esperado."

echo "▶ Verificando que o banco obedece à matriz de permissões por papel (E124)…"
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$SCRIPT_DIR/../supabase/tests/e124_matriz_por_papel.sql"
echo "✅ Servidor e banco obedecem à matriz de permissões."
