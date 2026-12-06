# ADR-007: Multi-tenant Defense-in-Depth com Proxy Wrapper (`withOrg`)

> **Consolidação 2026-12-07:** existiam dois arquivos com o mesmo número — este e
> `007-org-isolation-proxy.md`. Os dois estavam aceitos e descreviam a mesma decisão com detalhes
> complementares. Este texto reúne o conteúdo dos dois; nada foi descartado. Nenhum link do repositório
> apontava para o arquivo removido.

## Status
Aceito

## Contexto
Em sistemas multi-tenant, o vazamento de dado entre organizações é o risco de segurança mais crítico. O RLS do
Supabase é a primeira linha de defesa, mas bug no código do frontend (esquecer um `.eq("organization_id", id)`)
pode expor dado ou gerar escrita entre tenants que, embora bloqueada pelo banco, produz comportamento
inconsistente na tela.

## Decisão
Defesa em profundidade com o wrapper `withOrg`, exportado como `db` em `src/integrations/supabase/withOrg.ts`,
que usa `Proxy` de JavaScript para interceptar toda chamada ao cliente Supabase:

1. **Fail-closed**: operação de escrita (insert, update, delete) em tabela escopada falha imediatamente quando
   não há organização ativa definida.
2. **Injeção automática**: `INSERT` recebe o `organization_id` da organização ativa; `SELECT` recebe
   `.eq("organization_id", orgId)`; `UPDATE`/`DELETE` têm o filtro forçado pela org ativa.
3. **Validação de payload**: `OrgMismatchError` quando o payload tenta gravar organização diferente da ativa.
4. **Prevenção de movimentação**: `UPDATE` que tente alterar o `organization_id` de um registro é bloqueado.
5. **Registry de tabelas**: só tabela listada em `ORG_SCOPED_TABLES` sofre interceptação, o que deixa tabela
   global (como `profiles`) funcionar normalmente. O registry é conferido por teste gerado das migrations
   (`withOrg.registry.test.ts`, `orgFixtureSync.test.ts`, `scripts/ci/gerar-org-scoped-fixture.mjs`).
6. **Tratamento global**: integração com `orgErrorHandler` para disparar aviso e redirecionar na violação.

## Consequências
- **Positivo**: probabilidade de bug de isolamento cai, e o frontend fica mais limpo por não repetir o filtro
  de organização em cada consulta.
- **Positivo**: o frontend não tenta "cruzar a fronteira" entre organizações.
- **Negativo**: overhead de `Proxy`, desprezível diante da latência de rede.
- **Risco**: desenvolvedor esquece de incluir a tabela nova no `ORG_SCOPED_TABLES`. Mitigação: teste de
  sincronia gerado das migrations.
- **Regra**: o uso de `supabase.from()` direto é desencorajado para tabela escopada; usar `db.from()`.

## Referências
- `src/integrations/supabase/withOrg.ts` — `ORG_SCOPED_TABLES:87`, `OrgMismatchError:243`,
  `MissingOrgContextError:263`, `raise:290`, `ensureSameOrg:299`, `fromOrg` com o `Proxy` em `:348-359`,
  fail-closed por operação em `:368` (insert), `:379` (update), `:397` (delete), `:419` (select) e também na
  lixeira (`:479`, `:492`, `:504`).
- `src/lib/orgErrorHandler.ts` + `src/components/lux/OrgErrorBanner.tsx` (aviso na tela)

> As referências de linha herdadas do arquivo antigo (`:220-267`, `:331-334`, `:342-395` e
> `orgErrorHandler.ts:15`) estavam erradas — apontavam para comentário do registry e para `strip()`, e o
> handler fica em `src/lib/`, não em `src/integrations/supabase/`. Corrigidas aqui contra o arquivo atual.
- ADR-002 (RLS) — este ADR é a camada de aplicação sobre o RLS.
