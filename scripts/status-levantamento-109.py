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
# (tabela, coluna, tipo enum que a aplicacao conhece)
ALVOS = [
    ("campaigns", "status", {"draft", "active", "paused", "completed", "archived"}),
    ("workflows", "status", {"draft", "active", "paused", "completed", "failed", "running"}),
    ("scrape_jobs", "status", {"pending", "running", "working", "completed", "failed", "cancelled"}),
]


def levantar(conn, tabela: str, coluna: str, esperado: set[str] | None) -> None:
    print(f"\n## {tabela}.{coluna}")
    with conn.cursor() as cur:
        # Tipo real da coluna. Se for enum, o banco ja barra valor fora da lista e
        # CHECK adicional e redundante -- foi o caso das tres colunas da etapa 109.
        cur.execute(
            "select t.typname, t.typtype"
            "  from pg_attribute a"
            "  join pg_class cl on cl.oid = a.attrelid"
            "  join pg_namespace n on n.oid = cl.relnamespace"
            "  join pg_type t on t.oid = a.atttypid"
            " where n.nspname = 'public' and cl.relname = %s and a.attname = %s"
            "   and a.attnum > 0 and not a.attisdropped",
            (tabela, coluna),
        )
        linha = cur.fetchone()
        if linha is None:
            print("_coluna nao existe_")
            return
        tipo_nome, tipo_kind = linha

        if tipo_kind == "e":
            cur.execute(
                "select e.enumlabel from pg_enum e join pg_type t on t.oid = e.enumtypid"
                " join pg_namespace n on n.oid = t.typnamespace"
                " where n.nspname = 'public' and t.typname = %s order by e.enumsortorder",
                (tipo_nome,),
            )
            labels = [r[0] for r in cur.fetchall()]
            print(f"_enum `public.{tipo_nome}` -- o proprio enum barra valor fora da lista; CHECK adicional e redundante_")
            print("| valor do enum |")
            print("| --- |")
            for lb in labels:
                marca = " **!!**" if esperado is not None and lb not in esperado else ""
                print(f"| `{lb}`{marca} |")
            if esperado is not None:
                faltando = sorted(esperado - set(labels))
                if faltando:
                    print(f"\n**!! a aplicacao conhece valor que o enum NAO aceita:** {faltando}")
            return

        cur.execute(
            "select coalesce(" + coluna + ", '<NULL>') as v, count(*)"
            " from public." + tabela + " group by 1 order by 2 desc, 1"
        )
        linhas = cur.fetchall()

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
