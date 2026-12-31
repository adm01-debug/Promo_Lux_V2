#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# check-functions-boot.sh
#
# Chama cada function do repositorio em producao e falha quando alguma nao
# inicia. Function com erro de import publica sem erro e so responde 503
# (BOOT_ERROR) na primeira chamada: em 2026-12-29 sete ficaram assim por dois
# dias sem aviso.
#
# Usa OPTIONS (preflight): nao precisa de chave e nao executa a regra da
# function. 401 e 4xx em geral contam como "iniciou"; 5xx, 404 (nao publicada)
# e falta de resposta contam como fora do ar, depois de 3 tentativas.
#
# Uso: bash scripts/check-functions-boot.sh [dir-de-functions]
#   FUNCTIONS_BASE_URL  troca o endereco (usado no teste)
#   ESPERA_SEGUNDOS     pausa entre tentativas (padrao 5)
# Saida: 0 = todas iniciam; 1 = ha function fora do ar.
# ---------------------------------------------------------------------------
set -uo pipefail

DIR="${1:-supabase/functions}"
export BASE="${FUNCTIONS_BASE_URL:-https://pttzwlbidamibjssqiqb.supabase.co/functions/v1}"
export ESPERA="${ESPERA_SEGUNDOS:-5}"

NOMES=$(find "$DIR" -mindepth 2 -maxdepth 2 -name index.ts -printf '%h\n' 2>/dev/null \
  | xargs -r -n1 basename | grep -v '^_' | sort -u)
if [ -z "$NOMES" ]; then
  echo "::error::Nenhuma function encontrada em $DIR"
  exit 1
fi

testar() {
  local status
  for tentativa in 1 2 3; do
    status=$(curl -s -m 25 -o /dev/null -w '%{http_code}' -X OPTIONS "$BASE/$1")
    case "$status" in
      000 | 404 | 5??) [ "$tentativa" = 3 ] || sleep "$ESPERA" ;;
      *) return 0 ;;
    esac
  done
  echo "$1 $status"
}
export -f testar

FORA=$(xargs -P 10 -I{} bash -c 'testar "$1"' _ {} <<<"$NOMES" | sort)
TOTAL=$(grep -c . <<<"$NOMES")

if [ -n "$FORA" ]; then
  while read -r nome status; do
    echo "::error::Function fora do ar: $nome (HTTP $status)"
  done <<<"$FORA"
  echo "$(grep -c . <<<"$FORA") de $TOTAL functions fora do ar."
  exit 1
fi
echo "OK: as $TOTAL functions iniciam."
