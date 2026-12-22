#!/usr/bin/env bash
# =============================================================================
# Guarda de comportamento — dois workers não pegam a mesma tarefa (A-128)
# =============================================================================
# `claim_scrape_tasks` depende de `FOR UPDATE SKIP LOCKED` para que duas
# invocações simultâneas do worker nunca processem a mesma tarefa. Isso não dá
# para testar num arquivo .sql só: precisa de DUAS conexões ao mesmo tempo, uma
# segurando a transação aberta enquanto a outra tenta reservar.
#
# O roteiro: a tarefa de teste entra na fila com prioridade máxima e SLA já
# estourado (primeira da fila em qualquer ordenação), o worker A reserva dentro
# de uma transação que fica aberta ~6 s, e nesse meio o worker B tenta reservar
# a mesma tarefa. B tem de voltar de mãos vazias.
#
# As duas transações terminam em ROLLBACK e a tarefa de teste é apagada no fim,
# mas o fixture precisa estar COMMITADO para a outra conexão enxergar — por isso
# este guard recusa banco remoto e só roda no Postgres descartável.
#
# Uso:
#   supabase db start
#   SUPABASE_DB_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres \
#     bash scripts/check-fila-sem-duplicata.sh
# =============================================================================
set -euo pipefail

DB_URL="${SUPABASE_DB_URL:-${DATABASE_URL:-}}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/_db-guard.sh
source "$SCRIPT_DIR/_db-guard.sh"
require_db_url "$DB_URL" "guard de corrida entre workers"

if [[ "$DB_URL" != *"@127.0.0.1:"* && "$DB_URL" != *"@localhost:"* ]]; then
  echo "::error::guard de corrida entre workers: este guard escreve no banco e so roda em Postgres local/descartavel."
  echo "SUPABASE_DB_URL aponta para um host remoto. Suba um banco efemero (supabase db start)"
  echo "e aponte para 127.0.0.1 — nunca para producao."
  exit 1
fi

FIXTURE_ID="00000000-a128-4000-8000-000000000001"
TMP_A="$(mktemp)"

FIXTURE_USER="00000000-a128-4000-8000-00000000a128"
FIXTURE_ORG="00000000-a128-4000-8000-0000000000aa"

CRIOU_FIXTURE=0
limpar() {
  psql "$DB_URL" -q -c "DELETE FROM public.scrape_queue WHERE id = '$FIXTURE_ID';" >/dev/null 2>&1 || true
  if [[ "$CRIOU_FIXTURE" == "1" ]]; then
    # A org de teste nasce com o seed de role_permissions e deixa trilha em
    # audit_logs, que e append-only e nao tem ON DELETE CASCADE (nem deve ter).
    # Sem apagar a trilha, o DELETE de organizations falha por FK e o fixture
    # fica no banco, virando "a primeira organizacao" para o guard seguinte.
    # A trilha do proprio fixture sai com o escape de transacao que o
    # `prune_audit_logs` usa (lux.audit_logs_purge), nao por DDL nova.
    psql "$DB_URL" -q -c "BEGIN; SELECT set_config('lux.audit_logs_purge', 'on', true); DELETE FROM public.audit_logs WHERE organization_id = '$FIXTURE_ORG'; COMMIT;" >/dev/null 2>&1 || true
    psql "$DB_URL" -q -c "DELETE FROM public.organizations WHERE id = '$FIXTURE_ORG';" >/dev/null 2>&1 || true
    psql "$DB_URL" -q -c "DELETE FROM auth.users WHERE id = '$FIXTURE_USER';" >/dev/null 2>&1 || true
  fi
  rm -f "$TMP_A"
}
trap limpar EXIT

ORG="$(psql "$DB_URL" -At -c "SELECT id FROM public.organizations ORDER BY created_at LIMIT 1;")"
USUARIO=""
if [[ -n "$ORG" ]]; then
  USUARIO="$(psql "$DB_URL" -At -c "SELECT user_id FROM public.organization_members WHERE organization_id = '$ORG' ORDER BY created_at LIMIT 1;")"
fi
if [[ -z "$ORG" || -z "$USUARIO" ]]; then
  # Replay em banco vazio: nao ha cliente para pegar. Cria o fixture com
  # COMMIT (a outra conexao precisa enxergar) e remove no trap de saida.
  # Usuario em auth.users primeiro: FK de organization_members.user_id
  # (20261213130000) e trigger handle_new_organization copiando o owner_id.
  ORG="$FIXTURE_ORG"
  USUARIO="$FIXTURE_USER"
  psql "$DB_URL" -q -v ON_ERROR_STOP=1 <<SQL
INSERT INTO auth.users (id, email, instance_id, aud, role)
VALUES ('$USUARIO', 'qa-fila-duplicata@exemplo.com', '00000000-0000-0000-0000-000000000000',
        'authenticated', 'authenticated')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.organizations (id, name, slug, owner_id)
VALUES ('$ORG', 'QA Fila Duplicata', 'qa-fila-duplicata', '$USUARIO')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.organization_members (organization_id, user_id, role)
VALUES ('$ORG', '$USUARIO', 'admin')
ON CONFLICT DO NOTHING;
SQL
  CRIOU_FIXTURE=1
fi

echo "▶ Verificando se dois workers disputam a mesma tarefa de raspagem…"

psql "$DB_URL" -v ON_ERROR_STOP=1 -q <<SQL
DELETE FROM public.scrape_queue WHERE id = '$FIXTURE_ID';
INSERT INTO public.scrape_queue
  (id, organization_id, user_id, source, payload, status, attempts, max_attempts,
   priority, next_run_at, sla_seconds, created_at, updated_at)
VALUES
  ('$FIXTURE_ID', '$ORG', '$USUARIO', 'gmaps', '{"q":"guarda a128"}'::JSONB, 'queued', 0, 6,
   1000, now() - INTERVAL '1 minute', 60, now() - INTERVAL '1 hour', now() - INTERVAL '1 hour');
SQL

# Worker A: reserva e segura a transacao aberta por ~6 s.
psql "$DB_URL" -At -v ON_ERROR_STOP=1 >"$TMP_A" 2>&1 <<SQL &
BEGIN;
SELECT 'A=' || count(*) FROM public.claim_scrape_tasks(1, 'guard-a') WHERE id = '$FIXTURE_ID';
SELECT pg_sleep(6);
ROLLBACK;
SQL
PID_A=$!

sleep 2

# Worker B: tenta a mesma tarefa com a de A ainda aberta. ROLLBACK para nao
# deixar marca em nenhuma outra tarefa que ele tenha pego.
B="$(psql "$DB_URL" -At -v ON_ERROR_STOP=1 <<SQL
BEGIN;
SELECT 'B=' || count(*) FROM public.claim_scrape_tasks(1, 'guard-b') WHERE id = '$FIXTURE_ID';
ROLLBACK;
SQL
)"
B="$(printf '%s\n' "$B" | grep -o 'B=[0-9]*' | head -n 1 | cut -d= -f2)"

wait "$PID_A" || true
A="$(grep -o 'A=[0-9]*' "$TMP_A" | head -n 1 | cut -d= -f2)"

if [[ "${A:-}" != "1" ]]; then
  echo "::error::FALHOU 1: o worker A nao conseguiu reservar a tarefa de teste (A=${A:-vazio})."
  cat "$TMP_A"
  exit 1
fi

if [[ "$B" != "0" ]]; then
  echo "::error::FALHOU 2: os dois workers pegaram a MESMA tarefa (B=$B)."
  echo "claim_scrape_tasks precisa de FOR UPDATE SKIP LOCKED no CTE de selecao;"
  echo "sem isso a mesma raspagem roda duas vezes e cobra duas vezes do provedor."
  exit 1
fi

echo "✅ Corrida entre workers conforme o esperado (A reservou, B voltou vazio)."
