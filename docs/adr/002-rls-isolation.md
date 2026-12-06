# ADR-002: RLS por user_id em Todas as Tabelas

## Status
**Substituído pelo ADR-007.** O modelo descrito aqui (`user_id = auth.uid()`) era o da fase inicial, com uma
conta por usuário. Hoje o isolamento é por **organização**: `organization_id` + `is_org_member(_org_id, _user_id)`
(migration `20260422201601:67`), com o `withOrg` no frontend como camada extra. As "12 tabelas" citadas na
decisão são hoje **127** tabelas em `public`, e a medição de 2026-12-07 em produção mostra **0 tabelas sem
RLS**. O texto abaixo fica como registro histórico.

## Contexto
Sistema multi-tenant onde cada usuário tem dados isolados. Necessário garantir que nenhum usuário acesse dados de outro.

## Decisão
- RLS habilitado em todas as 12 tabelas
- Políticas `SELECT/INSERT/UPDATE/DELETE` com `user_id = auth.uid()` para role `authenticated`
- Política `ALL` com `service_role` para operações internas das edge functions
- Tabela `profiles` usa `id = auth.uid()` (PK = auth user ID)
- Trigger `handle_new_user` cria profile automaticamente no signup
- Edge function `rls-tests` valida isolamento automaticamente

## Consequências
- **Positivo**: Isolamento garantido no nível do banco; impossível bypass via API
- **Positivo**: Testes automatizados detectam regressões de segurança
- **Negativo**: Edge functions precisam usar `service_role` para operações cross-user
- **Regra**: Todo novo dado deve incluir `user_id` com default `auth.uid()`
