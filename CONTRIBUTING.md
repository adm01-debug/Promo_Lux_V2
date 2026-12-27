# 📐 Guia de Contribuição — LUX IA

## 🚀 Como Contribuir

1. **Trunk-Based Development**: Todo código novo entra via PR para `main`.
2. **Qualidade de Código**:
   - Rodar `bun run lint` antes de subir.
   - Rodar `bunx tsc --noEmit -p tsconfig.app.json` para validar tipos.
   - Rodar `bun run test` para validar lógica.
3. **Commits Semânticos**: Use o padrão [Conventional Commits](https://www.conventionalcommits.org/):
   - `feat:` nova funcionalidade
   - `fix:` correção de bug
   - `docs:` documentação
   - `refactor:` melhoria de código sem mudar comportamento
4. **Pull Requests**:
   - Todo PR deve passar pelo pipeline de CI.
   - Descreva as mudanças e vincule as tarefas/issues.

## 🧪 Testes e CI

O repositório tem **três suítes de teste executadas por pipelines diferentes**. Não misture: cada arquivo vai para o runner certo.

| Suíte                                    | Runner                                              | Arquivos                                    | Como rodar                                               |
| ---------------------------------------- | --------------------------------------------------- | ------------------------------------------- | -------------------------------------------------------- |
| **Unit (Node/vitest)**                   |
| pm run test / un run test (quality-gate) | <nome>.test.ts que importam itest                   | un run test                                 |
| **Edge Functions (Deno)**                | .github/workflows/edge-tests-daily.yml              | <nome>.test.ts **sem** itest (nativos Deno) | deno test --allow-net --allow-env --allow-read <arquivo> |
| **RLS/E2E Edge**                         | .github/workflows/edge-tests-daily.yml (job manual) | supabase/functions/rls-tests/               | supabase start + deno test supabase/functions/rls-tests/ |

**Regras práticas:**

- Teste novo que importa itest → suíte Node; **não** será coletado pelo workflow Deno.
- Teste novo Deno nativo (sem itest) → é descoberto automaticamente pelo job discover do edge-tests-daily.yml.
- Teste que exige banco/RLS/JWT → vai em supabase/functions/rls-tests/ e roda no job **manual** do workflow (requer supabase start local).
- Rode localmente no mesmo runner antes do push; a CI confirma, não descobre erro.

## 🏗️ Arquitetura

O projeto segue uma estrutura baseada em domínios e camadas:

- `src/components/lux/` — Componentes de UI organizados por feature.
- `src/hooks/` — Lógica de negócio e estado reusáveis.
- `src/integrations/supabase/` — Camada de dados e isolamento multi-tenant (`withOrg`).
- `supabase/functions/` — Lógica de backend (Edge Functions).

---

"Rumo à perfeição sempre. 10/10"

## Revisão de código: quem revisa e em quanto tempo

- **Quem revisa:** para mudança comum (front, edge function, workflow, config), o próprio autor mergeia
  com CI verde e sem conflito — o repositório tem um mantenedor só. Para o que a regra de fluxo reserva ao
  dono (migration/DDL em produção, CI, segredos, Dockerfile, infra, deleção de dado, arquitetura ou custo),
  a revisão é do dono do produto.
- **Prazo:** PR aberta para revisão do dono recebe resposta em até **3 dias úteis**; PR de mudança comum
  não fica aberta mais de **1 dia útil** sem merge ou comentário justificando a espera.
- **Revisão interna de segurança:** a cada trimestre, sobre as funções privilegiadas e as políticas de
  RLS. O resultado fica registrado em `docs/seguranca/` (relatório interno, não publicado).

## Registro de mudança (CHANGELOG)

**Regra única:** toda PR que altera comportamento em `src/`, `supabase/functions/`, `supabase/migrations/`
ou `scripts/` acrescenta uma linha em `## [Unreleased]` do `CHANGELOG.md`, na seção que combina
(`Adicionado`, `Alterado`, `Corrigido`, `Removido`).

- Formato da linha: `- **<O que mudou>**: <efeito para quem usa>. PR #<número>.`
- `node scripts/ci/check-changelog.mjs` verifica a PR (base `origin/main`); reprova quando o PR mexe em
  código e não acrescenta item em `## [Unreleased]`. Está ligado ao `.github/workflows/ci.yml`
  (job Security Scan) desde a PR #834.
- A linha nasce junto com a PR, não depois em lote: foi o que parou o CHANGELOG entre 2026-07 e 2026-12 —
  o período está resumido nele, sem detalhe por PR.
