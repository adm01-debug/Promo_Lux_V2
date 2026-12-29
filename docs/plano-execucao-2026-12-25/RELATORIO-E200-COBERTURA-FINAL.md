# E200 — Relatório final de cobertura

Fecha a onda 9. Todo número abaixo foi medido do `plano_200_etapas.csv` e da matriz
no mesmo commit deste arquivo — nenhum vem da memória de sessão. Recontagem em 31/12/2026.

## 1. As 200 etapas

| Situação | Etapas |
| --- | --- |
| Concluída (commit na `main` ou PR aberta) | 71 |
| Pendente — trabalho executável | 121 |
| Aguardando aprovação (Regra 8) | 7 |
| Bloqueada por decisão do dono | 1 |
| **Total** | **200** |

### Por onda (concluídas / total)

| Onda | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Concluídas | 5 | 5 | 12 | 9 | 20 | 0 | 2 | 7 | 5 | 6 |
| Total | 5 | 28 | 24 | 32 | 25 | 24 | 21 | 14 | 17 | 10 |

Avanço do plano: **71 de 200 etapas** (36%).

### O que falta, por tipo e risco

| Corte | Número |
| --- | --- |
| Exigem aprovação humana (Regra 8) | 92 |
| Não exigem — execução comum | 37 |
| Risco R0 / R1 / R2 / R3 | 7 / 6 / 24 / 92 |
| Tipo migration / edge / config / ci / verificação / docs / dado / teste / segredo / front | 39 / 29 / 16 / 16 / 11 / 5 / 4 / 4 / 3 / 2 |

**Leitura:** as 92 etapas com aprovação humana pendente são migration em
produção, CI/workflow, segredo, Dockerfile ou infraestrutura — o dono precisa liberar.
Já estão prontas e só esperam o merge: 7 etapa(s).

## 2. Decisões que travam etapas

41 decisões distintas aparecem nas 66 etapas ainda abertas.
As que mais pesam:

| Decisão | Etapas travadas |
| --- | --- |
| D02 | 5 |
| D07 | 5 |
| D05 | 3 |
| D06 | 3 |
| D32 | 3 |
| D41 | 3 |
| D03 | 2 |
| D12 | 2 |

As demais 33 decisões travam 1 ou 2 etapas cada. Nenhuma tem resposta
técnica: custam dinheiro, mudam arquitetura ou definem regra de negócio. A recomendação
de cada uma está no `PLANO_200_ETAPAS.md`.

## 3. Matriz de rastreabilidade — situação final de cada ID

A matriz tem **252 linhas**: 122 em aberto e 130 excluídas com motivo
registrado. Cada uma recebeu situação final:

| Situação do ID | IDs |
| --- | --- |
| Resolvido — a etapa que fecha já está concluída | 26 |
| Parcial — uma das etapas que fecham já concluiu | 22 |
| Em PR aguardando merge | 6 |
| Pendente — etapa aberta, sem bloqueio do dono | 68 |
| Descartado com motivo registrado | 130 |
| **Total** | **252** |

Os 22 IDs parcialmente resolvidos:

```
A-008  A-010  A-020  A-021
A-024  A-026  A-038  A-039
A-063  A-066  A-081  A-085
A-087  A-110  A-111  A-113
A-138  A-144  A-149  A-153
A-226  O23-gmaps-places-search
```

### Reconciliação do cabeçalho

O cabeçalho antigo da matriz dizia "276 IDs em aberto" e o relatório anterior contava
360 IDs. Nenhum dos dois números se sustenta: a contagem de linhas desta versão dá
252, e é a primeira que bate com o arquivo. A diferença é de inventário, não
de trabalho perdido — todo ID citado no relatório anterior existe ou nesta matriz ou
no `AUDITORIA-PRESERVACAO-2026-12-31.md`. Cabeçalho corrigido nesta etapa.

## 4. Pendências reais

1. **Regra 8.** As etapas de migration, CI e segredo ficam abertas por definição até o
   dono liberar. Não é falta de código.
2. **Decisões de negócio.** Não têm resposta técnica.
3. **Fila do Actions.** Enquanto os minutos da conta não forem restabelecidos, nenhuma
   PR fica verde sozinha; a verificação é local (`tsc`, `eslint`, `vitest`, `deno test`).

## 5. Como ler o plano daqui pra frente

- `plano_200_etapas.csv` é a fonte da verdade: a coluna `status` diz onde cada etapa está.
- `MATRIZ_RASTREABILIDADE.md` diz em qual etapa cada achado de auditoria terminou.
- Este relatório é o retrato do dia. Recongelar a cada onda fechada.
