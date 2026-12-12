# Decisão 092 — o modo demonstração continua cobrindo todas as rotas

**Achado:** G4-2 · **Etapa:** 092 · **Decidido em:** 02/12/2026 · **Camada:**
interface · segurança

## Decisão

**Manter o comportamento atual** (`src/App.tsx:132-142`: `if (isDemoMode)
return <>{children}</>;` antes da checagem de sessão) e **documentar**. Não
fechar a rota nem remover a demonstração nesta etapa.

## Por quê, pelo que está no código

1. **Não há dado de cliente exposto.** O visitante em modo demonstração não tem
   sessão no Supabase: a chave é só do navegador
   (`src/contexts/DemoContext.tsx:7-23`, `localStorage` `lux-demo-mode`). Toda
   leitura real passa por RLS, que exige `auth.uid()` membro da organização — o
   banco recusa. O que a demonstração mostra são as fixtures do próprio front.
   O achado G4-2 diz o mesmo com outras palavras: *"Não há vazamento de dados de
   clientes (o banco recusa quem não tem sessão)"*.
2. **As rotas "liberadas" não são porta de administração.** `/admin/companies`,
   `/monitoring` e `/settings/cnpj` leem pelo mesmo cliente do navegador. Sem
   sessão, elas renderizam a casca; não existe caminho de escrita privilegiada
   que a demonstração abra.
3. **Fechar custa mais do que resolve.** A demonstração é a porta de entrada de
   **7 suítes E2E** (`e2e/helpers/auth.ts:7` → `enterDemoMode`), e duas delas
   navegam para `/monitoring` já dentro do modo
   (`e2e/monitoring-navigation.spec.ts:20,29`,
   `e2e/instagram-dlq-replay.spec.ts:212`), além de
   `e2e/protected-navigation.spec.ts:18`, que testa justamente os dois lados do
   guarda. Trocar a liberação geral por uma lista de rotas mexe no guarda de
   rota **e** nessas suítes de uma vez, sem nenhum risco de dado em troca.
4. **O risco de verdade é outro, e é cosmético.** Página sem dado de exemplo
   quebra na frente do prospecto. Para as views de dentro de `/` isso já está
   tratado: `src/lib/demoViews.ts` lista as 18 sem dado de exemplo e o conteúdo é
   trocado por um aviso. As **três páginas de rota própria** (`/monitoring`,
   `/settings/cnpj`, `/admin/companies`) ficaram fora desse mecanismo — elas não
   são `View`, são rota, e nenhum aviso cobre.

## Pendência original (resolvida)

A lacuna acionável não era "fechar a rota", era **estender o aviso de
demonstração às três páginas de rota própria**, do mesmo jeito que
`shouldShowDemoNotice` (`src/lib/demoViews.ts:32-33`) já faz para as views.

Implementado: `Monitoring.tsx`, `CnpjSettingsPage.tsx` e `AdminCompanies.tsx`
retornam `<DemoNotice>` quando `isDemoMode` é verdadeiro (com "Voltar ao painel"
via `window.location.assign("/")`). Nenhum guarda de rota mudou, então as
suítes E2E que entram na demonstração continuam válidas.

## Quando esta decisão tem de ser revista

Qualquer um destes muda a conta e obriga a fechar a rota:

- uma rota passar a escrever ou ler com credencial de servidor a partir do front
  (hoje nenhuma faz);
- uma página de rota própria passar a mostrar dado agregado que não dependa de
  sessão;
- a demonstração deixar de ser requisito das suítes E2E.

## Verificação

Com `lux-demo-mode` ligado e sem sessão: `/` funciona com os dados de exemplo e
`/monitoring` abre a casca sem dado de cliente — é o comportamento mantido de
propósito, não um defeito pendente. Sem a chave, `e2e/protected-navigation.spec.ts`
confirma que `/` e `/monitoring` redirecionam para `/login`.

## Resolução

O aviso foi estendido às três rotas por `src/components/lux/DemoRouteBanner.tsx`
(montado em `App.tsx`) + a lista em `src/lib/demoRotas.ts`; coberto por
`src/components/lux/__tests__/DemoRouteBanner.test.tsx`. O guarda de rota
continua como decidido acima.
