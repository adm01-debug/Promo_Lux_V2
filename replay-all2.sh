#!/bin/bash
cd /home/joaquim_ataides/plx-replay
DBURL='postgresql://supabase_admin:postgres@localhost:55321/plx_replay_clean'
FAIL="$PWD/replay-failures.txt"
: > "$FAIL"
echo "--- APLICANDO MIGRATIONS EM BANCO LIMPO ---"
i=0; fails=0; ok=0
for f in $(ls supabase/migrations/*.sql | sort); do
  i=$((i+1))
  out=$(psql "$DBURL" -v ON_ERROR_STOP=1 -q -f "$f" 2>&1)
  if [ $? -ne 0 ]; then
    fails=$((fails+1))
    err=$(echo "$out" | grep -iE 'ERROR' | head -1)
    echo "FAIL $i :: $(basename $f) :: $err" >> "$FAIL"
  else
    ok=$((ok+1))
  fi
done
echo "=== TOTAL: $i migrations, $ok ok, $fails falhas ===" >> "$FAIL"
echo "--- RESULTADO ---"
cat "$FAIL"