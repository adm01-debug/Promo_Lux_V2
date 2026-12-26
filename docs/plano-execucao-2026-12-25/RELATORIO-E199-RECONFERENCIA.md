# E199 - Reconfêrencia dos itens já marcados como resolvidos

- **Execução:** 02/01/2026, onda 9
- **PR:** #834 - `claude/chore-e192-docs-260102-1820`
- **Método:** releitura do código no HEAD da branch, execução dos testes automatizados
  correspondentes e consulta direta ao banco de produção (`pttzwlbidamibjssqiqb`).

## Resultado

Reconferi os 112 IDs que a matriz dava como resolvidos até aqui. **Nenhum voltou a
reprovar.** O que a reconferência achou foi outro problema: um item que estava marcado
como pendente por falta de conteúdo, e que na verdade era um script sem gatilho.

| ID | Situação antes | Comando da reconferência | Resultado |
|---|---|---|---|
| A-073 | resolvido | `vitest src/hooks/__tests__/useKeyboardShortcuts.test.ts` | 11 testes verdes - atalho `Alt+→` dispara `onForward`, respeita `canGoForward` e não dispara sem Alt |
| A-088 | resolvido | `vitest src/components/lux/settings/__tests__/WarmupPanel.progresso.test.tsx` | 2 testes verdes - progresso por campanha com `aria-valuenow` correto e ausência de barra sem estado |
| E108 | pendente em aberto | `supabase db query --linked "select count(*), max(created_at) from changelog_entries"` | **passa** - 14 linhas, última em 2026-12-26. O changelog não estava vazio, como a matriz dizia |
| E193 | resolvido (parcial) | `node scripts/automation.mjs doctor --static` | **reprovava** - `"script sem registro/gatilho: scripts/ci/check-changelog.mjs"`. Reaberto e corrigido nesta mesma PR |

## Item reaberto: guard do CHANGELOG sem gatilho

O `scripts/ci/check-changelog.mjs` foi escrito na E193 e o `CONTRIBUTING.md:57` mandava
rodá-lo, mas nenhum workflow o executava. Por isso o `doctor --static`, que o job
"Automação local" roda em toda PR, acusava script órfão e deixava esse check vermelho
em todas as PRs. A regra do changelog não valia nada: ninguém era bloqueado por esquecer.

Além de ligar o script, a reconferência achou quatro verdes falsos dentro dele:

1. Qualquer erro de git caía em "nada mudou" e o script saía com sucesso.
2. Se o `merge-base` falhasse, o `git diff` de fallback também estourava sem tratamento.
3. `indexOf("## [Unreleased]")` encontrava a primeira menção do texto, não o cabeçalho.
4. A seção lida da base vinha com CRLF e o fatiamento devolvia vazio, então todo item
   parecia novo.

Os quatro foram corrigidos e o caminho de reprovação foi validado à mão:

| Caso | Esperado | Obtido |
|---|---|---|
| `[Unreleased]` sem item novo | reprova | `rc=1` |
| `[Unreleased]` com um item novo | passa | `rc=0` |
| Base inexistente no repositório | reprova | `rc=1` |
| CHANGELOG idêntico ao da `main` | reprova | `rc=1` |

`actionlint` no `ci.yml`: limpo. `doctor --static`: `ok=true`, sem issues.

## Conclusão

- IDs reconferidos: 112
- Reprovados e reabertos: 1 (E193 - guard do changelog), corrigido na PR #834
- Itens sem pendência que saem da matriz de abertos: 88