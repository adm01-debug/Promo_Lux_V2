#!/usr/bin/env python3
"""
Etapa 109 (achados G20-2, G29-2): levantamento dos valores existentes nas
colunas de situacao antes de criar CHECK.

O plano e explicito: "CHECK em tabela com valor invalido existente faz a
migration falhar e pode travar a aplicacao do lote inteiro. Levante antes,
sempre." Este script so LE.

Uso:
  SUPABASE_DB_URL=postgres://... python3 scripts/status-levantamento-109.py

Saida: uma secao por coluna, com a contagem agrupada por valor. Valores fora
do conjunto esperado aparecem marcados com "!!" para o dono decidir se viram
legado permitido ou precisam de correcao de dados.
"""
from __future__ import annotations

import os
import sys

try:
    import psycopg2
except ImportError:  # pragma: no cover
    print("psycopg2 ausente; instale com: pip install psycopg2-binary", file=sys.stderr)
    raise SystemExit(2)

# (tabela, coluna, valores que a aplicacao entende hoje)
ALVOS = [
    ("campaigns", "status", {"draft", "active", "paused", "completed"}),
    ("workflows", "status", None),
    ("scrape_jobs", "status", None),
]


def levantar(conn, tabela: str, coluna: str, esperado: set[str] | None) -> None:
    print(f"\n## {tabela}.{coluna}")
    with conn.cursor() as cur:
        cur.execute(
            "select column_default is not null from information_schema.columns"
            " where table_schema = 'public' and table_name = %s and column_name = %s",
            (tabela, coluna),
        )
        if cur.fetchone() is None:
            print("_coluna nao existe_")
            return

        cur.execute(
            f'select coalesce({coluna}, \'<NULL>\') as v, count(*)'
            f" from public.{tabela} group by 1 order by 2 desc, 1"
        )
        linhas = cur.fetchall()

    if not linhas:
        print("_tabela vazia_")
        return

    total = sum(n for _, n in linhas)
    print(f"_total: {total}_\n")
    print("| valor | linhas |")
    print("| --- | --- |")
    for valor, n in linhas:
        marca = ""
        if esperado is not None and valor not in esperado:
            marca = " **!!**"
        print(f"| `{valor}`{marca} | {n} |")

    if esperado is not None:
        fora = [v for v, _ in linhas if v not in esperado]
        if fora:
            print(f"\n**!! {len(fora)} valor(es) fora do conjunto que a tela entende:** {fora}")
            print("Decidir antes da migration: corrigir os dados ou incluir o valor no CHECK.")
        else:
            print("\nTodos os valores existentes estao dentro do conjunto esperado.")


def main() -> int:
    dsn = os.environ.get("SUPABASE_DB_URL")
    if not dsn:
        print("SUPABASE_DB_URL ausente", file=sys.stderr)
        return 2

    conn = psycopg2.connect(dsn)
    try:
        conn.set_session(readonly=True, autocommit=False)
        with conn.cursor() as cur:
            cur.execute("set local statement_timeout = '60s'")
        print("# Levantamento das colunas de situacao (etapa 109)")
        for tabela, coluna, esperado in ALVOS:
            levantar(conn, tabela, coluna, esperado)
        conn.rollback()
    finally:
        conn.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())