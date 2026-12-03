#!/usr/bin/env bash
# =============================================================================
# Guard de banco — decisão única quando falta SUPABASE_DB_URL/DATABASE_URL.
#
# Etapa 001 (achado G13-1): os cinco scripts de guarda do job "Database Guards"
# saíam com sucesso sem consultar nada quando a variável não existia. Em
# 0c2d567 o CI reportou success emitindo só cinco avisos — o check obrigatório
# da main nunca validou nada.
#
# Regra:
#   CI definida (ou GITHUB_ACTIONS)  -> FALHA. Um guard que não consulta o banco
#                                       não é um guard aprovado.
#   Máquina local                    -> AVISO, exit 0 (quem roda local já sabe).
#
# PR de fork não entra aqui: o job "Database Guards" em .github/workflows/ci.yml
# já tem `if:` que só o executa em push, dispatch ou PR do próprio repositório,
# então o caso "fork sem secrets" nunca chega a este script.
#
# Uso, depois das variáveis:
#   source "$(dirname "${BASH_SOURCE[0]}")/_db-guard.sh"
#   require_db_url "$DB_URL" "guard de grants/RLS"
# =============================================================================

require_db_url() {
  local db_url="$1"
  local nome="${2:-guard}"

  [[ -n "$db_url" ]] && return 0

  if [[ -n "${CI:-}" || -n "${GITHUB_ACTIONS:-}" ]]; then
    echo "::error::${nome}: SUPABASE_DB_URL (ou DATABASE_URL) não configurada."
    echo "Um guard de banco sem conexão não valida nada. Configure o segredo de leitura"
    echo "em Settings → Secrets → Actions (etapa 002) ou retire este script do job."
    exit 1
  fi

  echo "::warning::${nome}: SUPABASE_DB_URL (ou DATABASE_URL) não configurada — ignorado fora do CI."
  exit 0
}