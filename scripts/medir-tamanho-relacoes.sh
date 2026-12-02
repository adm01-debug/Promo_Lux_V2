#!/usr/bin/env bash
# =============================================================================
# Etapa 250 — Medir e registrar o tamanho das maiores tabelas (achado G19-2)
# =============================================================================
# Levantamento SÓ LEITURA: lista as dez maiores relações de `public`, a taxa de
# crescimento aproximada, quais delas aparecem em alguma rotina de limpeza e os
# índices nunca usados. Não escreve nada, não apaga nada — pode rodar em
# produção.
#
# Uso:
#   export SUPABASE_DB_URL='postgresql://...'   # projeto pttzwlbidamibjssqiqb
#   bash scripts/medir-tamanho-relacoes.sh                 # imprime na tela
#   bash scripts/medir-tamanho-relacoes.sh medicao.txt     # grava num arquivo
#
# Sem SUPABASE_DB_URL o script SAI COM ERRO (1): esta medição não tem como ser
# "verde sem medir nada" — um resultado vazio aqui seria tomado por "tabelas
# pequenas", que é o contrário do que o levantamento precisa apurar.
# =============================================================================
set -uo pipefail

DB_URL="${SUPABASE_DB_URL:-${DATABASE_URL:-}}"
SAIDA="${1:-}"

if [[ -z "$DB_URL" ]]; then
  echo "::error::SUPABASE_DB_URL (ou DATABASE_URL) não configurada — sem ela não há medição." >&2
  echo "        Pegue a connection string do projeto pttzwlbidamibjssqiqb (painel Supabase," >&2
  echo "        Project Settings → Database) e exporte antes de rodar." >&2
  exit 1
fi

if ! command -v psql >/dev/null 2>&1; then
  echo "::error::psql não encontrado. Instale o cliente do Postgres (postgresql-client)." >&2
  exit 1
fi

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

medir() {
  echo "# Medição de tamanho das relações — $(date -u '+%Y-%m-%dT%H:%M:%SZ') (UTC)"
  echo "# Banco: $(psql "$DB_URL" -Atc 'select current_database()' 2>/dev/null)"
  echo ""

  psql "$DB_URL" -v ON_ERROR_STOP=1 --pset=pager=off \
    -f "$RAIZ/scripts/sql/medir-tamanho-relacoes.sql"

  # `cron.job` só é legível com permissão no schema cron.
  if [[ "$(psql "$DB_URL" -Atc "select to_regclass('cron.job') is not null" 2>/dev/null)" == "t" ]]; then
    psql "$DB_URL" -v ON_ERROR_STOP=1 --pset=pager=off \
      -f "$RAIZ/scripts/sql/medir-limpeza-cron.sql"
  else
    echo ""
    echo "=== 5/6. Jobs de cron: NÃO LIDOS ========================================="
    echo "--- cron.job não está visível para este usuário. Rode as seções 5 e 6 de"
    echo "--- scripts/sql/medir-limpeza-cron.sql pelo SQL Editor do painel Supabase."
  fi
}

if [[ -n "$SAIDA" ]]; then
  medir | tee "$SAIDA"
  echo ""
  echo "✅ Medição gravada em $SAIDA"
else
  medir
fi
