#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# check-run-freshness.sh
#
# Guarda de corrida: diz ao job `apply` se este run ainda e o run da main.
#
# Motivo de existir: o grupo de concorrencia do workflow e serial
# (`cancel-in-progress: false`), correto para nao interromper um push no meio.
# O efeito colateral e que um run de um commit ANTIGO fica na fila (as vezes
# parado na aprovacao do environment) e so roda depois que a main ja avancou.
# Ao rodar, ele carrega um `supabase/migrations/` desatualizado, ve as versoes
# mais novas no historico remoto e aborta com
#   "Remote migration versions not found in local migrations directory"
# deixando a main com um X vermelho que nao e drift nenhum: quem aplicou foi o
# run mais novo. Foi o que aconteceu com o run 45361330244 (sha 588525f4) logo
# depois do merge da PR #172.
#
# O que fazer no lugar errado (NAO e o que este script faz): jamais rodar
# `supabase migration repair --status reverted` nesse caso, porque isso marca
# como nao aplicada uma migration que ESTA aplicada.
#
# Saida: escreve `aplicar=true|false` no $GITHUB_OUTPUT. Os steps que tocam o
# banco alvo usam `if: steps.<id>.outputs.aplicar == 'true'`.
#
# Compara SO `supabase/migrations`: commit que nao toca migration (documento,
# codigo de tela, script) nao supera este run. Antes a comparacao era o commit
# inteiro, e a main andar um commit de documento pulava a aplicacao de uma
# migration pendente -- foi o que deixou as 17 aprovadas de 29/12 fora da
# producao (execucao recusada por estar superada).
#
# Run superado ainda que nao aplicou nada termina VERMELHO: a execucao que
# pulou a aplicacao nao pode reportar sucesso, porque sucesso sem aplicar
# esconde justamente a migration que ficou de fora. Quem aplica e o run do
# commit mais novo, e ele e quem fica verde.
#
# Fail-open: se o `git fetch` falhar (rede), seguimos com `aplicar=true`. Um
# hiccup de rede nao pode liberar nem bloquear migration.
# ---------------------------------------------------------------------------
set -uo pipefail

APLICAR="true"
BRANCO="${GITHUB_REF_NAME:-main}"
SHA="${GITHUB_SHA:-}"
# Caminho comparado: trocavel no teste. Em producao, o das migrations.
ESCUTA="${CHECK_FRESHNESS_ESCOPO:-supabase/migrations}"

if [ -z "$SHA" ]; then
  echo "Sem GITHUB_SHA (execucao local?): seguindo."
else
  if git fetch --quiet --depth=1 origin "$BRANCO" 2>/dev/null; then
    ATUAL="$(git rev-parse FETCH_HEAD 2>/dev/null)"
    if [ -z "$ATUAL" ] || [ "$ATUAL" = "$SHA" ]; then
      echo "Run em dia: ${SHA:0:8} e o topo de $BRANCO."
    elif git diff --quiet "$SHA" "$ATUAL" -- "$ESCUTA" 2>/dev/null; then
      echo "Run em dia para $ESCUTA: $BRANCO andou ate ${ATUAL:0:8}, mas sem mudar $ESCUTA. Aplicacao segue."
    else
      APLICAR="false"
      echo "::error title=Run superado::Run superado: $BRANCO esta em ${ATUAL:0:8} e mudou $ESCUTA desde ${SHA:0:8}. Nada foi aplicado aqui - o run do commit mais novo e quem aplica."
    fi
  else
    echo "::warning::check-run-freshness: nao consegui ler origin/$BRANCO; seguindo sem a guarda de corrida."
  fi
fi

if [ -n "${GITHUB_OUTPUT:-}" ]; then
  printf 'aplicar=%s\n' "$APLICAR" >> "$GITHUB_OUTPUT"
else
  printf 'aplicar=%s\n' "$APLICAR"
fi
# Run superado termina vermelho: "sucesso" numa execucao que nao aplicou nada
# esconde a migration pendente. Os steps de banco ja sao pulados por
# `aplicar=false`; o codigo de saida e o que conta para quem olha a execucao.
if [ "$APLICAR" != "true" ]; then
  exit 1
fi
