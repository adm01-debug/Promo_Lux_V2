#!/usr/bin/env bash
# E128 (achado A-150): acao de terceiro so entra no CI travada por codigo fixo.
#
# Tag (`@v7`) e branch (`@main`) podem ser movidas pelo dono da acao: o codigo
# que roda no nosso CI muda sem commit nenhum aqui. Exige SHA de 40 caracteres
# (imagem `docker://`: digest sha256). Caminho local (`./`) e do proprio
# repositorio e fica de fora.
#
# Uso: bash scripts/check-actions-pinned.sh [diretorio .github]
# Saida: 0 sem achado; 1 com ::error:: listando arquivo:linha.
set -euo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ALVO="${1:-$RAIZ/.github}"

mapfile -t ARQUIVOS < <(find "$ALVO" -type f \( -name '*.yml' -o -name '*.yaml' \) | sort)

# `uses:` como chave YAML: no inicio da linha, depois de "- " ou dentro de { }.
CHAVE="(^[[:space:]]*(-[[:space:]]+)?|[{,][[:space:]]*)[\"']?uses[\"']?[[:space:]]*:[[:space:]]*"

TOTAL=0
FALHOU=0
while IFS= read -r achado; do
  [ -n "$achado" ] || continue
  TOTAL=$((TOTAL + 1))
  arquivo="${achado%%:*}"
  resto="${achado#*:}"
  num="${resto%%:*}"
  valor="$(sed -E "s/.*${CHAVE}//; s/^[\"']//; s/[\"'[:space:],}#].*//" <<< "${resto#*:}")"
  case "$valor" in
    ./*) continue ;;
    docker://*) [[ "$valor" =~ @sha256:[0-9a-f]{64}$ ]] && continue ;;
    *) [[ "$valor" =~ ^[^@]+@[0-9a-f]{40}$ ]] && continue ;;
  esac
  echo "::error file=${arquivo#"$RAIZ"/},line=$num::acao sem codigo fixo (SHA de 40 caracteres): '$valor'"
  FALHOU=1
done < <(if [ "${#ARQUIVOS[@]}" -gt 0 ]; then grep -HnE "$CHAVE" "${ARQUIVOS[@]}" || true; fi)

# Sem nenhum `uses:` o guard nao conferiu nada (diretorio errado): nao e verde.
if [ "$TOTAL" -eq 0 ]; then
  echo "::error::nenhum 'uses:' encontrado em $ALVO -- o guard nao conferiu nada"
  exit 1
fi
[ "$FALHOU" -eq 0 ] || exit 1
echo "✅ $TOTAL referencias 'uses:' conferidas, todas travadas."
