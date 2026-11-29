# Verificação das etapas 102, 103 e 104 (achado G29-1)

Estas três etapas não pedem código: pedem **prova** de que o `closed_at`
gravado pela etapa 100 e preenchido pela etapa 101 destrava as três
funcionalidades que dependiam dele. Abaixo o resultado, medido em PostgreSQL 15
com os **núcleos das consultas reais** copiados das migrations.

Reprodução: PostgreSQL 15 em container descartável, uma organização, dois
vendedores (Ana e Bruno) e quatro negócios — 2 ganhos da Ana (R$ 1.000 e
R$ 2.000), 1 perdido do Bruno (R$ 700) e 1 aberto da Ana (R$ 500). Estado
inicial igual ao de produção antes das etapas 100/101: **todos os negócios
fechados sem `closed_at`**.

## 102 — ranking de vendedores

Consulta: núcleo de `public.org_leaderboard`
(`20261122180000_org_leaderboard.sql:7-9,44-45`).

| Vendedor | Antes                            | Depois                              |
| -------- | -------------------------------- | ----------------------------------- |
| Ana      | `won_deals = 0`, `won_value = 0` | `won_deals = 2`, `won_value = 3000` |
| Bruno    | `won_deals = 0`, `won_value = 0` | `won_deals = 0`, `won_value = 0`    |

Ana fecha com 2 ganhos de R$ 1.000 + R$ 2.000 = **R$ 3.000**, que é exatamente
o que a consulta manual soma. Bruno aparece zerado porque o negócio dele é
**perdido** — o ranking conta apenas `won`. Correto.

**Conclusão:** a função estava certa; faltava o dado. Nenhuma alteração na view.

## 103 — acompanhamento de metas

Consulta: núcleo de `public.sales_goal_progress`, métrica `won_value`
(`20261122170000_sales_goals.sql:89-99`).

| Métrica                     | Antes | Depois |
| --------------------------- | ----- | ------ |
| `won_value` no mês corrente | `0`   | `3000` |

Confere com a soma manual (R$ 1.000 + R$ 2.000). A meta passa a mostrar
progresso diferente de zero.

> Armadilha registrada no plano: a soma dessa função mistura moedas (etapa 118).
> A conferência usou uma organização com moeda única, então os dois defeitos não
> se confundem.

## 104 — sugestão de próxima ação

Consulta: filtro de `next_best_actions` para a organização
(`20261122270000_next_best_action.sql:187`).

|            | Antes                                                       | Depois       |
| ---------- | ----------------------------------------------------------- | ------------ |
| Candidatos | **4**                                                       | **1**        |
| Quais      | `Ana aberto`, `Ana ganho 1`, `Ana ganho 2`, `Bruno perdido` | `Ana aberto` |

Antes, três negócios **já fechados** recebiam sugestão de próxima ação — o
efeito invertido que o plano previu: como `closed_at` era sempre nulo, o filtro
`closed_at IS NULL` deixava passar tudo. Depois, só o negócio realmente aberto
aparece.

**Conclusão:** nenhuma sugestão aponta para negócio fechado.

## O que falta

A confirmação **em produção** depende de as etapas 100 (#316) e 101 (#317)
serem aprovadas e aplicadas. Até lá, estas três ficam provadas em banco local,
não na tela do dono.
