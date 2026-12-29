# Schema das Tabelas Principais — LUX IA

> **Este arquivo é um índice.** O esquema completo (todas as tabelas, todas as colunas, tipos,
> PK e FK) **não** é mantido aqui — manter à mão um documento com ~2.000 colunas garantia que ele
> ficasse velho. Ele vive em um lugar gerado automaticamente:

| O que você quer                       | Onde está                                                                 |
| ------------------------------------- | ------------------------------------------------------------------------- |
| Colunas, tipos, PK, FK de cada tabela | `docs/contexto/supabase/` na branch `contexto` (regenerado a cada 10 min) |
| Resumo de negócio por tabela          | [DATA_DICTIONARY.md](./DATA_DICTIONARY.md)                                |
| Números gerais do banco               | [ESTADO_ATUAL.md](./ESTADO_ATUAL.md) §1 e §2                              |
| Regras de negócio                     | [contexto/regras/](./contexto/regras/)                                    |

## Números de referência (2026-01-02)

| Dimensão                                 |                             Valor |
| ---------------------------------------- | --------------------------------: |
| Tabelas em `public`                      |                           **164** |
| Colunas em `public`                      |                         **1.984** |
| Policies                                 | **404**, cobrindo **145** tabelas |
| Tabelas `service_role`-only (sem policy) |                             **7** |
| Views de leitura                         |                            **12** |
| Extensões instaladas                     |                             **8** |

## Como consultar o schema sem depender deste arquivo

```bash
git fetch origin contexto
git show origin/contexto:docs/contexto/supabase/README.md
```

## Histórico

A versão anterior deste documento (extraída de `information_schema` em 2026-12-12, ainda descrevendo
o banco da plataforma antiga de hospedagem) foi preservada em
[estado/schema-tabelas-principais-2026-12-12.md](./estado/schema-tabelas-principais-2026-12-12.md) —
serve como registro daquela data, não como referência atual.
