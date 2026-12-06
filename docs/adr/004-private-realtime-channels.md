# ADR-004: Realtime com Canais por Escopo e RLS

## Status
Aceito. Revisado em 2026-12-06.

## Contexto
O sistema usa Supabase Realtime para atualizar a UI quando empresas, jobs, automacoes,
notificacoes e historicos mudam. Canais sem escopo expoem dados entre organizacoes.

Versao original deste ADR (2026-03) previa canal um-a-um por `user_id`
(`companies-{userId}`, `scrape-jobs-{userId}`). O produto evoluiu: o isolamento correto
passou a ser por **organizacao** (todos os membros de uma org veem os mesmos dados, e
ninguem de fora ve nada), e para dado pessoal por `user_id`.

## Decisao
1. **A autorizacao do Realtime e a RLS da tabela.** O servidor do Realtime avalia as
   policies de `SELECT` para o JWT do assinante antes de entregar `postgres_changes`.
   Canal so e seguro quando a tabela publicada tem RLS e policy restritiva — sem isso,
   qualquer autenticado recebe tudo (e o prefixo `private:` do nome NAO muda isso).
2. **Toda tabela em `supabase_realtime` precisa de RLS** escopada por `organization_id`
   ou por `user_id`. Guarda automatica: `src/integrations/supabase/__tests__/realtimeChannels.test.ts`.
3. **Nome do canal carrega o escopo** (`org:<id>:...`, `private:<user_id>:...`) e o
   filtro `postgres_changes` repete o mesmo escopo, para reduzir trafego e deixar a
   intencao explicita no codigo.
4. **Canal so e criado quando o escopo existe** (usuario autenticado e/ou organizacao ativa).

## Consequencias
- **Positivo**: isolamento garantido pelo banco, nao pelo nome do canal; menos canais que
  a versao original (um por org em vez de um por usuario).
- **Negativo**: um canal por org por tabela; trocar de org recria a subscription.
- **Regra**: canal novo sem escopo no nome, ou tabela publicada sem RLS escopada, quebra a
  guarda de teste e nao entra.
