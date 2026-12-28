# Auditoria de preservação — 31/12/2026

Levantamento byte a byte de todo trabalho de agente que não está na `main`,
para cumprir a regra do dono de não perder nada.

## Números do repositório

| Situação | Quantidade |
| --- | --- |
| Branches no remoto (fora a `main`) | 90 |
| Com PR aberta | 36 |
| Órfãs (sem PR aberta) | 54 |
| Órfãs com conteúdo **fora** da `main` | 52 |
| PRs fechadas **sem merge** | 78 |
| PRs fechadas sem merge **com branch viva e conteúdo fora da main** | 19 |

## O que foi feito

As 19 PRs fechadas sem merge tiveram a branch copiada para um ramo permanente no
GitHub, com o nome `arquivo/261231/pr<numero>`. O conteúdo não existe mais só no
disco nem depende da branch original continuar viva.

Elas estão listadas em `ARQUIVO-261231.md`.

## Achados

### A divisão das telas da Lusha nunca foi terminada

Seis PRs tentaram a mesma divisão (E109 a E112): #806, #807, #809, #812, #826 e #811.
Todas tocam `LushaIntelligenceView.tsx`. A #826 juntava as outras e foi fechada.

**Medição da #826 depois de rebasear na `main`:** 66 erros de TypeScript.
Arquivos incompletos de verdade:

- `CardNovaBusca.tsx` — sem `Sparkles`, `ScrollArea`, `RotateCw`, `toast` nos imports;
  usava `validateDomain`, `validateLinkedinCompanyUrl`, `setCopiedLinkedin` e
  `setRevealedData` sem receber por prop.
- `HistoricoDeBuscasCard.tsx` — usava `setDomain`, `setLinkedinCompanyUrl`,
  `setDomainError`, `setLinkedinError` sem prop.
- `notificacoes/PreferenciasDeNotificacoesDialog.tsx` — sem o ícone `Bell`.
- `oraculo/ResultadosDoOraculoList.tsx` — não exporta o que `OracleV2Panel` importa.
- `OracleV2Panel.tsx` — `BuscaDeDecisoresCard` recebe 5 props que o tipo não declara.

Ou seja: **a #826 nunca compilou**. Não é trabalho pronto descartado por engano —
é trabalho pela metade que precisa ser terminado.

O conteúdo está preservado no ramo `arquivo/261231/lusha-incompleta-826`.

### O que a `main` já tem e a #826 não tinha

- Preferências de notificação persistidas **na conta** (`useLushaNotifPrefs`), e não em
  `localStorage`.
- Acentos corretos (`negócio`, não `neg?cio`) no `OracleV2Panel`.
- `error` e `onRetry` no `ResultadosList`.

Qualquer ressuscitação da #826 precisa **partir da `main`** e só acrescentar a
extração, nunca reverter esses três pontos.

## E109 — o que ficou feito

O histórico de buscas foi extraído para `src/components/lux/lusha/HistoricoBuscasLusha.tsx`
(329 linhas, 18 props explícitas). A tela caiu de 2.282 para 2.021 linhas. Quatro testes
em `src/components/lux/lusha/__tests__/HistoricoBuscasLusha.test.tsx`, todos verdes.

O que falta da E109/E110 é a divisão dos outros blocos (busca, resultados, notificações),
que é justamente o trabalho incompleto acima.