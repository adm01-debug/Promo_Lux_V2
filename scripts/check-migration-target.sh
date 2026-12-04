#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# check-migration-target.sh
#
# Guarda de ambiente. Roda ANTES de qualquer `supabase link` / `db push` no CI.
#
# Motivo de existir: o erro mais caro num fluxo de migração não é uma migration
# ruim — é uma migration boa aplicada no banco errado. Este script recusa a
# execução se:
#   * as credenciais do ambiente não estiverem presentes;
#   * o project ref do ambiente do GitHub for igual ao de outro ambiente
#     (indício clássico de secret copiado de staging para production);
#   * o ref não tiver o formato esperado de um project ref do Supabase.
#
# Variáveis esperadas (vindas do GitHub Environment):
#   SUPABASE_PROJECT_REF      (vars)    — ref do projeto alvo
#   SUPABASE_ACCESS_TOKEN     (secrets) — token da conta/CI (dispensável quando
#                                         só SUPABASE_DB_URL está presente)
#   SUPABASE_DB_PASSWORD      (secrets) — senha do banco do projeto alvo
#   SUPABASE_DB_URL           (secrets) — conexão somente leitura (etapa 041)
#   EXPECTED_PROJECT_REF      (vars, opcional) — trava dura: se definida, o ref
#                                                precisa ser exatamente este.
# ---------------------------------------------------------------------------
set -uo pipefail

ERRORS=0

fail() {
  echo "::error::$1"
  ERRORS=$((ERRORS + 1))
}

REF="${SUPABASE_PROJECT_REF:-}"

# Etapa 041: o job `plan` (pull request) deixou de receber token e senha. Ele
# recebe só `SUPABASE_DB_URL`, que é conexão somente leitura (read_only_connection)
# — não dá para migrar nada com ela, então não precisa de credencial de escrita.
# Os jobs que realmente aplicam (`apply`, `retire`) continuam exigindo o trio
# completo abaixo.
if [ -n "${SUPABASE_DB_URL:-}" ] && [ -z "${SUPABASE_ACCESS_TOKEN:-}" ]; then
  MODO_DIRETO=1
else
  MODO_DIRETO=0
fi

# PR sem segredo (fork, bot): nada foi entregue. O job `plan` de PR roda so em
# modo informativo (STRICT=0) e nao escreve nada — ai a ausencia das variaveis
# nao e erro, e sim "nada a validar". `apply`/`retire` nunca passam STRICT=0.
if [ "${STRICT:-1}" = "0" ] && [ -z "$REF" ] && [ -z "${SUPABASE_DB_URL:-}" ]; then
  echo "::notice title=Guarda de ambiente pulada::sem SUPABASE_PROJECT_REF nem SUPABASE_DB_URL (PR sem credencial). Nada foi tocado no banco."
  exit 0
fi

if [ -z "$REF" ]; then
  fail "SUPABASE_PROJECT_REF não definido. Configure-o como variável do GitHub Environment alvo."
fi

if [ "$MODO_DIRETO" -eq 0 ]; then
  if [ -z "${SUPABASE_ACCESS_TOKEN:-}" ]; then
    fail "SUPABASE_ACCESS_TOKEN ausente. Configure-o como secret do GitHub Environment alvo."
  fi

  if [ -z "${SUPABASE_DB_PASSWORD:-}" ]; then
    fail "SUPABASE_DB_PASSWORD ausente. Configure-o como secret do GitHub Environment alvo."
  fi
fi

# Project refs do Supabase são 20 caracteres alfabéticos minúsculos.
if [ -n "$REF" ] && ! [[ "$REF" =~ ^[a-z]{20}$ ]]; then
  fail "SUPABASE_PROJECT_REF='$REF' não tem o formato de um project ref do Supabase (20 letras minúsculas)."
fi

# Trava dura opcional por ambiente.
if [ -n "${EXPECTED_PROJECT_REF:-}" ] && [ "$REF" != "$EXPECTED_PROJECT_REF" ]; then
  fail "Ambiente errado: esperado '$EXPECTED_PROJECT_REF', recebido '$REF'. Abortando antes de tocar no banco."
fi

if [ "$ERRORS" -gt 0 ]; then
  exit 1
fi

echo "✅ Alvo validado: project ref ${REF:0:6}…${REF: -4} (ambiente '${GITHUB_ENVIRONMENT_NAME:-${1:-desconhecido}}')."
