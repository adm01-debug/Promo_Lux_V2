#!/usr/bin/env bash
# E165 / I07-37.
#
# Spec de ponta a ponta que nenhum workflow executa nao prova nada: ela pode
# ficar meses quebrada sem ninguem notar (foi o caso das 5 suites de fila,
# Instagram e Oraculo). Este guarda exige que TODA spec de e2e/ apareca em
# algum arquivo de .github/workflows/ ou esteja na lista de excecoes abaixo,
# com o motivo escrito.
#
# Uso: bash scripts/check-e2e-specs-com-executor.sh
# Saida: 0 quando toda spec tem executor ou motivo; 1 com ::error:: por spec orfa.
set -u

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$RAIZ" || exit 1

# Specs sem executor, com o motivo. Cada linha comeca pelo nome do arquivo;
# o motivo comeca depois de |. Ordem alfabetica.
EXCECOES="
e2e/dlq-web-smoke.spec.ts|exige Supabase local com HIKER_MOCK_MODE e o worker da fila; o job rls-tests publica o resultado pelo check-reaper-dlq
e2e/instagram-dlq-replay.spec.ts|exige Supabase local + mock do worker (nunca chama o Instagram de verdade)
e2e/instagram-worker-smoke.spec.ts|exige Supabase local + mock do worker
e2e/oracle-v2.spec.ts|exige sessao real (E2E_TEST_EMAIL); depende da semente local da E166
e2e/oracle-decisor-flow.spec.ts|exige sessao real (E2E_TEST_EMAIL/E2E_TEST_PASSWORD) e a funcao oracle-decide com chave real; nao roda no Supabase local sem isso
"

falhas=0
while IFS= read -r spec; do
  nome="$spec"
  if grep -rqs -- "$nome" .github/workflows/; then
    continue
  fi
  if printf '%s\n' "$EXCECOES" | grep -q "^$(printf '%s' "$nome" | sed 's/[.[\*^$]/\\&/g')|"; then
    continue
  fi
  echo "::error file=$nome::spec de e2e sem executor em .github/workflows/ e sem motivo na lista de excecoes do scripts/check-e2e-specs-com-executor.sh"
  falhas=$((falhas + 1))
done < <(find e2e -maxdepth 1 -name '*.spec.ts' | sort)

if [ "$falhas" -ne 0 ]; then
  echo "check-e2e-specs-com-executor: $falhas spec(s) sem executor."
  exit 1
fi
echo "check-e2e-specs-com-executor: ok"
