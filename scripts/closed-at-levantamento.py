#!/usr/bin/env python3
"""Etapa 101 / G29-1: levantamento somente leitura dos negocios sem closed_at.

Nao altera nada. Imprime contagens para decidir o backfill.
"""
import os
import sys

import psycopg

URL = os.environ.get("SUPABASE_DB_URL", "").strip()
if not URL:
    print("SUPABASE_DB_URL ausente -- nada a medir", file=sys.stderr)
    sys.exit(0)

SQL = """
SELECT s.type AS tipo,
       count(*) AS total,
       count(*) FILTER (WHERE d.closed_at IS NOT NULL) AS com_data,
       count(*) FILTER (WHERE d.closed_at IS NULL)     AS sem_data
FROM public.deals d
JOIN public.deal_stages s ON s.id = d.stage_id
WHERE d.deleted_at IS NULL
GROUP BY s.type
ORDER BY s.type;

SELECT count(*) AS fechados_sem_data
FROM public.deals d
JOIN public.deal_stages s ON s.id = d.stage_id
WHERE d.deleted_at IS NULL AND s.type IN ('won','lost') AND d.closed_at IS NULL;

SELECT count(*) AS total_deals_ativos
FROM public.deals WHERE deleted_at IS NULL;

SELECT count(*) AS atualizados_antes_de_criados
FROM public.deals
WHERE deleted_at IS NULL AND updated_at < created_at;
"""

with psycopg.connect(URL, connect_timeout=30) as conn:
    with conn.cursor() as cur:
        cur.execute(SQL)
        blocos = 0
        while True:
            blocos += 1
            print(f"--- resultado {blocos} ---")
            print(" | ".join(d.name for d in cur.description))
            for row in cur.fetchall():
                print(" | ".join("" if v is None else str(v) for v in row))
            if not cur.nextset():
                break