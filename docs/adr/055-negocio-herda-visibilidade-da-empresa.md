# ADR-055 - quem pode ver um negocio

- **Status:** aceito (E106, G02-A4)
- **Data:** 2026-12-26
- **Decisao pendente:** D16 - opcao **A**

## Contexto

`companies` e `campaigns` ganharam, em `20261214200000_visibilidade_por_registro_a4.sql`, a
coluna `visibility` (`private` | `team` | `org`, padrao `org`) e a funcao
`public.pode_ver_registro(visibility, user_id, organization_id)`. A policy de `deals`, ao
contrario, liberava o negocio para **todo** membro da organizacao: quem abria um negocio de
empresa privada via titulo, valor e cliente de um registro reservado a outro vendedor. As
tabelas satelites (`deal_activities`, `deal_tasks`, `deal_predictions`) tinham o mesmo furo -
a timeline entregava o conteudo do negocio escondido.

A auditoria registrou o achado como G02-A4 e abriu a decisao D16 com duas opcoes:

- (A) o negocio herda a regra da empresa vinculada, sem campo novo na tela;
- (B) escolha propria em cada negocio: mais controle e mais um campo.

## Decisao

**Opcao A.** O negocio nao ganha `visibility` propria - ele herda a da empresa. Assim o
vendedor nao precisa decidir duas vezes o mesmo sigilo, e o comportamento pedido pela etapa
("um vendedor nao ve o negocio reservado de outro") sai sem tela nova nem campo a preencher.

Regra implementada em `public.deal_visivel(company_id, owner_id, org_id)`:

- negocio **sem empresa** (`company_id` nulo) continua visivel para toda a organizacao - e o
  padrao `org` e o que a E106 manda preservar;
- negocio **com empresa** aparece so quando a empresa aparece para quem consulta, ou seja,
  quando `pode_ver_registro(companies.visibility, companies.user_id, companies.organization_id)`
  e verdadeiro e a empresa nao esta na lixeira.

A funcao e `security invoker` de proposito: ela so le `companies`, e le com o privilegio de
quem consulta (que ja passa pela policy de `companies`). Sem isso, uma `security definer` que
lesse `deals` causaria recursao de policy.

As tres tabelas satelites seguem o mesmo negocio com `exists (... from public.deals d ...)`,
entao quem nao ve o negocio tambem nao ve as atividades, tarefas e previsoes dele.

## Consequencias

- Negocio de empresa `private` passa a aparecer **so para o dono** da empresa.
- Negocio de empresa `team` aparece para quem esta num time em comum com o dono.
- Negocio de empresa `org` e negocio sem empresa: sem mudanca para nenhum membro.
- Leitura de `deals` fica um pouco mais cara (um `exists` em `companies`); o indice
  `idx_companies_visibility (organization_id, visibility)` cobre o filtro.
- Quem quiser reservar um negocio passa a reservar **a empresa** - a tela de empresas ja tem
  esse seletor e o selo na lista.

## Reverter

Recriar as quatro policies com `public.is_org_member(organization_id, auth.uid())`
(e `deleted_at is null` apenas em `deals`) e depois
`drop function public.deal_visivel(uuid, uuid, uuid);`.
