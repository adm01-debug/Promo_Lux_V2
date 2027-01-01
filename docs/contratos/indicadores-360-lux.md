# Fonte `lux` — o que entrega na porta `indicadores-360`

Porta: `GET /rest/v1/rpc/indicadores_360_lux` do banco do Promo_Lux_V2; chave no cabecalho `X-Indicadores-Chave`.
Estreia declarada: **05/01/2027**; antes dela a porta responde sem itens e o painel nao mostra numero.
O contrato do lado do Promo 360 esta em `docs/contratos/indicadores-360/_modelo.md` do Promo_360_V1.
A funcao segue o modelo da `indicadores_360_champions` (Champions) e o contrato `indicadores-360` (Q70, 23/12/2026).

## Como funciona

- `public.indicadores_360_chaves` guarda so o hash sha256 da chave (uma por consumidor; o valor em claro fica no Vault do consumidor).
  RLS habilitada e `REVOKE ALL` de `anon`/`authenticated`: ninguem le a tabela por PostgREST — a funcao `SECURITY DEFINER` e a unica porta.
- Sem chave ativa: a funcao lanca `42501` (`chave invalida para indicadores-360`), que o PostgREST devolve como 401.
- Sem dado: o item NAO vai na resposta (nunca zero no lugar de "sem dado").
- Contagem so a partir da data de estreia, no fuso `America/Sao_Paulo`.
- Sem dado pessoal: so contagem, unidade e o codigo do indicador.

## Ja entrega

| Codigo | O que e | De onde sai no Lux |
|---|---|---|
| `P00.LUX.I01` | Erros relatados pelo navegador no mes | `client_error_reports` (coletor com mascara, E325) |
| `P00.LUX.I02` | Assinaturas de erro distintas (fingerprint) no mes | `client_error_reports.fingerprint` |
| `P00.LUX.I03` | Empresas ativas no cadastro (nao apagadas) | `companies` (`deleted_at is null`) |
| `P00.LUX.I04` | Empresas enriquecidas | `companies.enriched = true` |
| `P00.LUX.I05` | Tarefas de raspagem criadas no mes | `scrape_jobs` |
| `P00.LUX.I06` | Resultados de raspagem gravados no mes | `scrape_results` |
| `P00.LUX.I07` | Pedidos de titular (LGPD) abertos agora | `data_subject_requests` (`pending`/`in_progress`/`open`) |

Nenhum vem por empresa emissora, vendedor ou cliente ainda: so o total.

## Falta entregar

- Codigos oficiais `Pnn.Fx.Iyy` do catalogo do Promo 360 para estes indicadores (o catalogo ainda nao tem a fonte `lux`).
- Recortes por cliente/ramo/produto e a linha do pedido (`recorte.pedido`/`etapa`), quando o catalogo definir.
- Cadastro da chave do Promo 360 em `public.indicadores_360_chaves` e do cabecalho `X-Indicadores-Chave` no cadastro de fontes do Promo 360.

## Regras combinadas

- `gerado_em` e `sinal_de_vida` sao a hora de Sao Paulo com `+00` (formato do `to_char` usado no modelo); a leitura do 360 aceita o instante.
- `referencia_abrir` e caminho relativo da tela do Lux; o Promo 360 resolve o link.
- Migracao: `supabase/migrations/20261231210000_porta_indicadores_360_lux.sql`.