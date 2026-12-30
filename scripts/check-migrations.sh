#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# check-migrations.sh
#
# Lint estático de supabase/migrations/. Não toca em banco nenhum, não precisa
# de credencial. Roda em qualquer máquina e no CI.
#
# Regras verificadas:
#   1. Nome no formato <timestamp 14 dígitos>_<slug>.sql
#   2. Sem timestamps duplicados (duas migrations no mesmo instante quebram a
#      ordenação determinística que o CLI usa).
#   3. Arquivo não vazio.
#   4. Sem statements proibidos (ALTER DATABASE, alterações em schemas
#      gerenciados pelo Supabase).
#   5. Todo CREATE TABLE em public tem GRANT + ENABLE ROW LEVEL SECURITY na
#      mesma migration.
#   6. Arquivo sem BOM UTF-8: com BOM o Postgres recusa o primeiro statement
#      (SQLSTATE 42601) e qualquer replay limpo para no arquivo.
#   7. Nenhuma migration nova cria policy dentro de guarda por NOME
#      (`IF NOT EXISTS (SELECT 1 FROM pg_policies ... policyname = '...')`).
#      A guarda por nome pula a criação quando já existe policy com o mesmo
#      nome e regra diferente, então o estado final depende do que o banco já
#      tinha. O padrão correto é `DROP POLICY IF EXISTS` + `CREATE POLICY`.
#   8. Nenhuma migration nova escreve endereço de projeto Supabase fora de
#      comentário (A-141): rotina agendada usa public.chamar_edge().
#   9. Nenhuma migration nova cria ou altera policy com auth.uid()/auth.role()
#      fora de (select ...) (A-042): a chamada solta roda uma vez por linha.
# ---------------------------------------------------------------------------
set -uo pipefail

DIR="supabase/migrations"
ERRORS=0
WARNINGS=0

# Baseline de grandfathering. Migrations com timestamp ANTERIOR a este valor
# foram escritas antes deste lint existir; suas tabelas já receberam GRANT/RLS
# em migrations posteriores, e reescrever histórico já aplicado é pior que o
# problema. Para elas, as regras de GRANT/RLS viram aviso, não erro.
# Migrations NOVAS (timestamp >= baseline) são validadas de forma estrita.
BASELINE="${MIGRATIONS_BASELINE:-20260727000000}"

fail() {
  echo "::error::$1"
  ERRORS=$((ERRORS + 1))
}

warn() {
  echo "::warning::$1"
  WARNINGS=$((WARNINGS + 1))
}

# Erro para migrations novas, aviso para as anteriores ao baseline.
fail_if_new() {
  local ts="$1" msg="$2"
  if [ "$ts" \> "$BASELINE" ] || [ "$ts" = "$BASELINE" ]; then
    fail "$msg"
  else
    warn "[legado] $msg"
  fi
}


if [ ! -d "$DIR" ]; then
  echo "Diretório $DIR não existe — nada a validar."
  exit 0
fi

shopt -s nullglob
FILES=("$DIR"/*.sql)
shopt -u nullglob

if [ ${#FILES[@]} -eq 0 ]; then
  echo "Nenhuma migration encontrada."
  exit 0
fi

echo "▶ Validando ${#FILES[@]} migrations em $DIR"

# A-044: migrations com hora invalida no nome que JA estao aplicadas em
# producao (renomear mudaria a versao no ledger e o Supabase reaplicaria).
TIMESTAMP_LEGADO=(
  20261122240000_audit_log_export.sql
  20261122250000_dsar_lgpd.sql
  20261122260000_dlp_pii_masking.sql
  20261122270000_next_best_action.sql
  20261122280000_cron_instagram_worker.sql
  20261122310000_c14_ab_significance.sql
  20261122340000_cb_alert_settings_grant.sql
  20261124240000_api_alert_error_rate_5xx.sql
  20261126240000_dsar_apagamento_coluna_gerada_e_actor_id.sql
  20261126250000_chave_hubspot_sem_exposicao_anon.sql
  20261126260000_reaper_filas_webhook_cnpj_bitrix.sql
  20261126270000_campaign_messages_reserva_envio.sql
  20261207240000_snapshot_da_dlq_uma_vez_por_hora.sql
  20261207250000_espelho_empresas_cnpj_unico.sql
  20261207260000_espelho_contatos_da_origem.sql
  20261207270000_cron_sync_espelho.sql
  20261207280000_rpcs_da_ui_de_volta_ao_alcance.sql
)

# --- 1, 3 e 6: formato do nome, arquivo não vazio e ausência de BOM ---------
for f in "${FILES[@]}"; do
  base=$(basename "$f")
  if ! [[ "$base" =~ ^[0-9]{14}_[A-Za-z0-9._-]+\.sql$ ]]; then
    fail "Nome inválido: $base (esperado <14 dígitos>_<slug>.sql — use 'supabase migration new <slug>')"
  fi
  # A-044: 14 digitos nao bastam -- "20261217310000" seria 2026-12-17 as 31h.
  # Nao quebra o Supabase (ele ordena por texto), mas confunde quem le e
  # qualquer ferramenta que trate o prefixo como data. As 17 abaixo ja estao
  # aplicadas em producao com esse nome: renomear mudaria a versao no ledger e
  # o Supabase tentaria aplicar de novo. Por isso elas so geram aviso; qualquer
  # nome novo com hora invalida e erro.
  if [[ "$base" =~ ^([0-9]{4})([0-9]{2})([0-9]{2})([0-9]{2})([0-9]{2})([0-9]{2})_ ]]; then
    mes=$((10#${BASH_REMATCH[2]})); dia=$((10#${BASH_REMATCH[3]}))
    hora=$((10#${BASH_REMATCH[4]})); minuto=$((10#${BASH_REMATCH[5]})); segundo=$((10#${BASH_REMATCH[6]}))
    if [ "$mes" -lt 1 ] || [ "$mes" -gt 12 ] \
       || [ "$dia" -lt 1 ] || [ "$dia" -gt 31 ] \
       || [ "$hora" -gt 23 ] || [ "$minuto" -gt 59 ] || [ "$segundo" -gt 59 ]; then
      msg="$base: timestamp invalido (${BASH_REMATCH[1]}-${BASH_REMATCH[2]}-${BASH_REMATCH[3]} ${BASH_REMATCH[4]}:${BASH_REMATCH[5]}:${BASH_REMATCH[6]}) -- use 'supabase migration new <slug>'"
      if printf '%s\n' "${TIMESTAMP_LEGADO[@]}" | grep -qxF "$base"; then
        warn "[legado] $msg"
      else
        fail "$msg"
      fi
    fi
  fi
  if [ ! -s "$f" ]; then
    fail "Migration vazia: $base"
  fi
  # BOM UTF-8 (EF BB BF) vira parte do primeiro token e o Postgres aborta o
  # statement; o Supabase Preview quebrou exatamente assim em 20261124040000.
  if [ "$(head -c 3 "$f" | od -An -tx1 | tr -d ' \n')" = "efbbbf" ]; then
    fail "$base: começa com BOM UTF-8 — remova com: sed -i '1s/^\xEF\xBB\xBF//' $f"
  fi
done

# --- 2: timestamps duplicados ----------------------------------------------
DUPES=$(for f in "${FILES[@]}"; do basename "$f" | cut -c1-14; done | sort | uniq -d)
if [ -n "$DUPES" ]; then
  while read -r ts; do
    [ -z "$ts" ] && continue
    fail "Timestamp duplicado: $ts"
  done <<< "$DUPES"
fi

# --- 4: statements proibidos ------------------------------------------------
# Atenção ao escopo: referenciar `auth.uid()` numa policy ou `REFERENCES
# auth.users` é legítimo e comum. O que é proibido é criar/alterar/derrubar
# OBJETOS dentro dos schemas gerenciados — por isso o schema precisa aparecer
# na posição do alvo do statement, não em qualquer lugar da linha.
MANAGED='auth|storage|realtime|supabase_functions|vault'
for f in "${FILES[@]}"; do
  base=$(basename "$f")
  ts=$(echo "$base" | cut -c1-14)

  if grep -qiE '^[[:space:]]*ALTER[[:space:]]+DATABASE\b' "$f"; then
    fail "$base: ALTER DATABASE não é permitido (rejeitado pelo Supabase)."
  fi

  # CREATE/ALTER/DROP TABLE <schema_gerenciado>.x
  if grep -qiE "(CREATE|ALTER|DROP)[[:space:]]+TABLE[[:space:]]+(IF[[:space:]]+(NOT[[:space:]]+)?EXISTS[[:space:]]+)?(${MANAGED})\." "$f"; then
    fail_if_new "$ts" "$base: CREATE/ALTER/DROP TABLE em schema gerenciado pelo Supabase."
  fi

  # CREATE TRIGGER ... ON <schema_gerenciado>.x
  if grep -qiE "CREATE[[:space:]]+(OR[[:space:]]+REPLACE[[:space:]]+)?TRIGGER\b" "$f" \
     && grep -qiE "^[[:space:]]*(BEFORE|AFTER|INSTEAD)[^;]*[[:space:]]ON[[:space:]]+(${MANAGED})\." "$f"; then
    fail_if_new "$ts" "$base: trigger criado em tabela de schema gerenciado pelo Supabase."
  fi

  # CREATE/DROP POLICY ... ON <schema_gerenciado>.x
  if grep -qiE "(CREATE|ALTER|DROP)[[:space:]]+POLICY[^;]*[[:space:]]ON[[:space:]]+(${MANAGED})\." "$f"; then
    fail_if_new "$ts" "$base: policy criada/alterada em schema gerenciado pelo Supabase."
  fi
done

# --- 5: CREATE TABLE public exige GRANT + RLS -------------------------------
for f in "${FILES[@]}"; do
  base=$(basename "$f")
  ts=$(echo "$base" | cut -c1-14)
  # Captura o nome de cada tabela criada no schema public nesta migration.
  TABLES=$(grep -ioE 'CREATE\s+TABLE\s+(IF\s+NOT\s+EXISTS\s+)?(public\.)?"?[a-z0-9_]+"?' "$f" \
    | sed -E 's/.*[[:space:]]//; s/public\.//; s/"//g' | sort -u)
  for t in $TABLES; do
    [ -z "$t" ] && continue
    if ! grep -qiE "GRANT[[:space:]].*[[:space:]]ON[[:space:]]+(TABLE[[:space:]]+)?(public\.)?\"?${t}\"?" "$f"; then
      fail_if_new "$ts" "$base: tabela public.${t} criada sem GRANT na mesma migration (PostgREST retornará permission denied)."
    fi
    if ! grep -qiE "ALTER[[:space:]]+TABLE[[:space:]]+(public\.)?\"?${t}\"?[[:space:]].*ENABLE[[:space:]]+ROW[[:space:]]+LEVEL[[:space:]]+SECURITY" "$f"; then
      fail_if_new "$ts" "$base: tabela public.${t} criada sem ENABLE ROW LEVEL SECURITY."
    fi
  done
done

# --- 6: sem guarda por nome de policy ---------------------------------------
# `IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE ... policyname = 'x')` pula
# a criação quando já existe policy homônima com regra diferente: a migration
# passa em silêncio e o estado final depende do que o banco tinha antes.
# O padrão determinístico é `DROP POLICY IF EXISTS x; CREATE POLICY x ...`.
for f in "${FILES[@]}"; do
  base=$(basename "$f")
  ts=$(echo "$base" | cut -c1-14)
  FLAT=$(sed 's/--.*$//' "$f" | tr '\n' ' ')
  if echo "$FLAT" | grep -qiE 'IF[[:space:]]+NOT[[:space:]]+EXISTS[^;]{0,200}pg_policies[^;]{0,200}policyname'; then
    fail_if_new "$ts" "$base: guarda por nome de policy (IF NOT EXISTS sobre pg_policies/policyname) — use DROP POLICY IF EXISTS + CREATE POLICY."
  fi
done

# --- 8: sem endereco de projeto Supabase escrito na migration ----------------
# A-141: endereco da producao no comando do cron faz toda copia do banco chamar a
# producao. Rotina agendada usa public.chamar_edge('<funcao>', corpo), que le o
# endereco do Vault. As migrations ja aplicadas ate 20261225120000 viram aviso.
for f in "${FILES[@]}"; do
  base=$(basename "$f")
  ts=$(echo "$base" | cut -c1-14)
  if sed 's/--.*$//' "$f" | grep -qiE 'pttzwlbidamibjssqiqb|[a-z0-9]{20}\.supabase\.(co|in)'; then
    BASELINE=20261225120001 fail_if_new "$ts" "$base: endereco de projeto Supabase escrito na migration — use public.chamar_edge() (endereco vem do Vault)."
  fi
done

# --- 9: policy com auth.uid()/auth.role() sempre dentro de (select ...) -------
# A-042: chamada solta e avaliada a cada linha lida; dentro de (select ...) o
# Postgres avalia uma vez por consulta. Vale de 20261227140000 em diante.
for f in "${FILES[@]}"; do
  base=$(basename "$f")
  ts=$(echo "$base" | cut -c1-14)
  [ "$ts" \< "20261227140000" ] && continue
  if ! sed 's/--.*$//' "$f" | tr '\n' ' ' | awk '
    BEGIN { RS = ";"; erro = 0 }
    {
      s = tolower($0)
      if (s !~ /(create|alter)[[:space:]]+policy[[:space:]]/) next
      gsub(/select[[:space:]]+auth\.(uid|role)[[:space:]]*\(\)/, "", s)
      if (s ~ /auth\.(uid|role)[[:space:]]*\(\)/) erro = 1
    }
    END { exit erro }'; then
    fail "$base: policy com auth.uid()/auth.role() fora de (select ...) — escreva (select auth.uid())."
  fi
done

echo "▶ Baseline de grandfathering: $BASELINE (migrations anteriores geram apenas aviso)"

if [ "$ERRORS" -gt 0 ]; then
  echo "::error::$ERRORS problema(s) bloqueante(s) nas migrations ($WARNINGS aviso(s) de legado)."
  exit 1
fi

echo "✅ Migrations válidas ($WARNINGS aviso(s) de legado, não bloqueantes)."

