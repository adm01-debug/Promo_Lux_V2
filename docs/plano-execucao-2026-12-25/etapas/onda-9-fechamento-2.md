# Fechamento — E194 a E200

Objetivo da onda: documentos, inventário e números batem com o que está no ar. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

### E194 — Corrigir ADRs e marcar relatórios superados ou simulados

- **Rastreio:** A-177, I07-23, A-169, A-171, D12-S81-A023, A-172, A-180, A-181, A-182, A-162, A-163, F01-AFL12
- **Onda / ordem:** onda 9 · depois de E190 · paralelizável com E191–E193, E195
- **Objetivo de negócio:** relatório antigo não é lido como situação atual.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-177 (`12` §4.10): ADRs com afirmações erradas (extensões em public e chave de (…) · I07-23 (`07`): ADR-012 cita relatório com nome que não existe · A-169 (`12` §4.10): Rodadas de engenharia (R18 a R40) com relatório simulado e (…) · A-171 (`12` §4.10): Métricas e alertas dos ADRs sem uso real para validar · D12-S81-A023 (`12` §8.1): ADR-003 afirma lista de origens e Zod em todas as funções · A-172 (`12` §4.10): Relatório 'final' de auditoria vende 10/10 e rotina que não (…) · A-180 (`12` §4.10): Documento de auditoria anuncia Sentry que não existe · A-181 (`12` §4.10): Registros de QA com dado superado · A-182 (`12` §4.10): Relatório de 05/12 sem marca de superado · A-162 (`12` §4.10): Documentos dizem que o plano de QA está 300 de 300 concluído · A-163 (`12` §4.10): Plano de QA manda apagar arquivos em uso · F01-AFL12 (`01`): Buscas do Google Maps sem cache de resultado
- **Escopo — fazer:**
  1. (A-177) Acrescentar nota datada de correção nos três ADRs, sem reescrever a decisão original.
  2. (I07-23) Corrigir a linha 36 do ADR-012 (mesma PR do A-177).
  3. (A-169) Corrigir o caminho do relatório no ADR-012.
  4. (A-169) Escrever public/reports/README.md dizendo que são simulações, com data e script de cada uma.
  5. (A-169) Rotular a §6 e a linha 114 do runbook de desastre como simulação.
  6. (A-169) Criar ADR curto das rodadas 36 e 40 a partir dos scripts existentes.
  7. (A-171) Acrescentar aos ADRs 012 e 018 a condição de reavaliação (volume mínimo e consulta que mede).
  8. (D12-S81-A023) Acrescentar nota datada ao ADR-003 depois do A-023.
  9. (A-172) Pôr aviso de documento superado no topo com link para o doc 12 e docs/LGPD.md.
  10. (A-172) Remover o PDF, ou regerá-lo com o aviso, e conferir que nada o publica.
  11. (A-180) Pôr nota de correção datada nas duas linhas.
  12. (A-181) Trocar a referência pela migration real (20261130060000 e 20261202030000).
  13. (A-181) Rodar scripts/sql/levantamento-055-jobs-importados.sql e levantamento-057-entregas-webhook.sql só leitura e preencher as tabelas.
  14. (A-181) Pôr aviso de retrato histórico no topo de 299-saida-guardas.txt.
  15. (A-182) Pôr aviso de superado em 08 e trocar o link do topo do 00-RESUMO.md para o doc 12.
  16. (A-162) Conferir no código de hoje cada etapa citada no A-162 (teto de crédito, registro Lusha, segundo fator, matriz, erro da API, isolamento no CI).
  17. (A-162) Escrever a errata no topo de 05-PROGRESSO.md com link para o doc 12.
  18. (A-162) Trocar a frase nos outros 4 arquivos por um link para a errata.
  19. (A-163) Acrescentar o aviso logo abaixo dos títulos das etapas 293 e 294 com a lista de quem importa cada arquivo hoje.
  20. (F01-AFL12) Corrigir a linha 77 de docs/AUDITORIA_FINAL_LUX_IA.md junto com o A-172.
- **Escopo — NÃO fazer:** nada além dos itens do rastreio; não refatorar o que funciona.
- **Arquivos/objetos esperados:** `docs/adr/008-soft-delete-policy.md`, `docs/adr/009-security-baseline.md`, `docs/adr/016-round22-attack-surface-reduction.md`, `docs/runbooks/disaster-recovery.md`, `docs/adr/012-round18-observability.md`.
- **Checklist de conclusão:**
  - [ ] grep -rn '300 de 300' docs --include=*.md | grep -v 12-auditoria | grep -vi errata -> vazio
  - [ ] sed -n '4550,4570p' docs/qa/04-PLANO.md | grep -c 'NÃO EXECUTAR' -> 2
  - [ ] grep -rhoE 'public/reports/[A-Za-z0-9_.-]+json' docs/adr | sort -u | while read f; do [ -f $f ] || echo $f; done -> vazio
  - [ ] grep -ci simula docs/runbooks/disaster-recovery.md -> maior que 0
  - [ ] grep -c 'Reavaliar quando' docs/adr/012-round18-observability.md docs/adr/018-round24-operational-depth.md -> 1 em cada
  - [ ] head -8 docs/AUDITORIA_FINAL_LUX_IA.md | grep -ci superado -> 1
  - [ ] grep -nE 'Corrigido em' docs/adr/008-soft-delete-policy.md docs/adr/009-security-baseline.md docs/adr/016-round22-attack-surface-reduction.md -> 1 em cada
  - [ ] grep -in sentry docs/AUDITORIA_BACKEND_SENIOR.md | grep -vi 'não existe' -> vazio
  - [ ] grep -c '_a medir_' docs/qa/LEVANTAMENTO-055-057.md -> 0
  - [ ] grep -n 20261125234500 docs/qa/05-PROGRESSO.md | grep -v substitu -> vazio
  - [ ] head -5 docs/auditoria-planejado/00-RESUMO.md | grep -c '12-auditoria-exaustiva' -> 1
  - [ ] grep -c 'Cobertura real' docs/adr/003-edge-functions-proxy.md -> 1
  - [ ] rg -n -i 'cache local' docs/AUDITORIA_FINAL_LUX_IA.md → 0 linhas ou marcado como não feito
  - [ ] grep -c 'web-scrape-round18.json' docs/adr/012*.md → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Inventário atualizado: todos os IDs do rastreio → resolvido (E194)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E195 — Refazer a matriz de maturidade e registrar o que ficou para depois

- **Rastreio:** G02-A5, R08-56, D00-56, I05-I14, G02-H1, G02-H6, G02-H9, G02-H12, G02-J8, G02-G5, G02-G1, G02-I9, A-025, F01-AF14, I05-I18, DPEN-S0, G02-E8, G02-F1, G02-G8, G02-J4, G02-C6, G02-R2.5, G02-G10, I05-P7, G02-D1, G02-I7, A-076, D00-40, R08-40, G02-P3, I05-F3, I05-F8, G02-DOC, A-167
- **Onda / ordem:** onda 9 · depois de E190 · paralelizável com E191–E194
- **Objetivo de negócio:** o dono vê o que existe, o que não existe e o que decidiu não fazer.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D45; D46; D47; D27
- **Contexto mínimo:** itens adiados por decisão do dono e as linhas de `docs/GAPS-ENTERPRISE.md` que ainda dizem o contrário do código (`02`, `12` §4).
- **Escopo — fazer:**
  1. Reconferir as 50 linhas da matriz §3 de `docs/GAPS-ENTERPRISE.md` com arquivo, linha ou objeto do banco, e atualizar a linha 290 e o Resumo Final (A-167, G02-DOC).
  2. Registrar em `docs/GAPS-ENTERPRISE.md`, por item do rastreio, a resposta do dono, a data e a condição para reabrir.
  3. Registrar o descarte de I05-F3 em `docs/AUDITORIA_FIRECRAWL.md` e o de I05-P7 em `docs/pesquisa-oss-linkedin-enrichment.md`.
- **Escopo — NÃO fazer:** não construir nenhum destes recursos; se alguma resposta for sim, registrar que o recurso pede plano próprio.
- **Arquivos/objetos esperados:** `docs/GAPS-ENTERPRISE.md`, `docs/pesquisa-oss-linkedin-enrichment.md`, `supabase/functions/oracle-enrich-contact/index.ts`, `docs/AUDITORIA_FIRECRAWL.md`.
- **Checklist de conclusão:**
  - [ ] Cada item adiado com motivo e condição para reabrir em `docs/GAPS-ENTERPRISE.md`
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Inventário atualizado: todos os IDs do rastreio → resolvido (E195)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E196 — Regerar os inventários e completar o manual das funções

- **Rastreio:** A-174, A-175, A-084, A-176, A-184, B06-O1
- **Onda / ordem:** onda 9 · depois de E190 · paralelizável com E192, E197, E198
- **Objetivo de negócio:** os inventários voltam a ser gerados, não escritos à mão.
- **Tipo:** docs · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-174 (`12` §4.10): Inventário de rotinas agendadas parado em 03/12 · A-175 (`12` §4.10): Inventário de funções do servidor defasado em três · A-084 (`12` §4.4): Função gmaps-places-search removida do código, falta sair (…) · A-176 (`12` §4.10): Manual das funções do servidor descreve 6 de 79 · A-184 (`12` §4.10): Gerador de regras ainda acusa tabela usada sem migration · B06-O1 (`06`): Especificação antiga da API em docs/openapi.ts continua (…)
- **Escopo — fazer:**
  1. (A-174) Rodar npm run inventario:crons e conferir os nomes contra cron.md; corrigir o gerador se ainda sobrarem as 3 removidas por laço.
  2. (A-174) Acrescentar o passo gerar-crons.mjs ao workflow semanal.
  3. (A-174) Atualizar as contagens de inventario/estado/README.md (58 edges, 46 rotinas).
  4. (A-175) Rodar npm run inventario:edges e abrir PR só com o arquivo gerado.
  5. (A-084) Rodar o gerador do inventário e versionar `inventario/estado/edges.json` (também resolve parte da A-175).
  6. (A-176) Atualizar o quadro de cobertura e a frase da linha 5 com a medição de hoje.
  7. (A-176) Documentar as funções chamadas por terceiros: scim, bi-embed, extension-ingest, webhook-dispatcher, track-open, track-click, email-unsubscribe.
  8. (A-176) Documentar as pagas e as chamadas pela tela: lusha-*, oracle-*, cnpj-enrich, campaign-*, message-send, calendar-sync.
  9. (A-176) Listar as internas de cron numa tabela única (nome, agenda, segredo exigido, efeito).
  10. (A-184) Em generate.py, ignorar __tests__, *.test.*, *.unit.*, e2e, fixtures e scripts ao montar tables_in_code, com teste em test_generate.py.
  11. (B06-O1) Remover docs/openapi.ts e trocar as citações em docs/agentes/servicos-externos.md e docs/estado/04-integracoes.md pela especificação servida.
- **Escopo — NÃO fazer:** nada além dos itens do rastreio; não refatorar o que funciona.
- **Arquivos/objetos esperados:** `scripts/inventario/gerar-crons.mjs`, `inventario/estado/crons.json`, `inventario/estado/README.md`, `inventario/estado/edges.json`, `docs/edge-functions.md`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] test ! -f docs/openapi.ts && grep -rn 'docs/openapi.ts' docs/agentes docs/estado → sem resultado
  - [ ] node scripts/inventario/gerar-crons.mjs --check -> exit 0
  - [ ] comparar nomes de crons.json com cron.md -> diferença vazia nos dois sentidos
  - [ ] total de inventario/estado/edges.json == ls -d supabase/functions/*/ | grep -vc _shared -> iguais (79 hoje)
  - [ ] para cada pasta de supabase/functions exceto _shared, grep do nome em docs/edge-functions.md -> 0 ausentes (hoje 69 ausentes)
  - [ ] tables_only_in_code no context.json gerado -> []
  - [ ] grep -c 'tabelas usadas no código sem migration' 11-GLOSSARIO-E-LACUNAS.md -> 0
  - [ ] curl -s -o /dev/null -w '%{http_code}' https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/gmaps-places-search -> 404
  - [ ] rg -c 'gmaps-places-search' inventario/estado/edges.json -> 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Inventário atualizado: B06-O1, A-174, A-175, A-176, A-184, A-084 → resolvido (E196)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E197 — Remover do navegador as mensagens técnicas em produção

- **Rastreio:** I07-11
- **Onda / ordem:** onda 9 · depois de E156 · paralelizável com E196, E198
- **Objetivo de negócio:** o cliente não vê detalhe técnico no navegador.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** I07-11 (`07`): O ADR-006 manda registrar erro no console só em desenvolvimento, mas há avisos sem essa condição em Workflows (6), Lusha (4), limite de tentativas (1) e na inicialização (2).
- **Escopo — fazer:**
  1. Criar auxiliar único (dev → console; produção → reportarErro) e aplicar nos arquivos citados.
  2. Estender o passo do security-scan a console.warn/error em src, com lista de exceções.
- **Escopo — NÃO fazer:** Não enviar dado pessoal no relato de erro.
- **Arquivos/objetos esperados:** `src/components/lux/WorkflowsView.tsx`, `src/components/lux/LushaIntelligenceView.tsx`, `src/hooks/useRateLimit.ts`, `src/main.tsx`, `.github/workflows/ci.yml`.
- **Checklist de conclusão:**
  - [ ] rg -n 'console\.(warn|error)' src -g '!**/__tests__/**' → só o auxiliar e exceções listadas
  - [ ] Security Scan → success
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: I07-11 → resolvido (E197)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E198 — Planejar o teste de invasão e o prazo de revisão de código

- **Rastreio:** G02-H14, B06-SC21
- **Onda / ordem:** onda 9 · depois de E190 · paralelizável com E191, E196, E197
- **Objetivo de negócio:** o teste externo acontece com as correções já no ar.
- **Tipo:** docs · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D48
- **Contexto mínimo:** G02-H14 (`02`): Nenhum relatório no repositório; a política de divulgação (SECURITY.md) existe. · B06-SC21 (`06`): Não há relatório de teste de invasão em docs e CONTRIBUTING.md não define prazo nem responsável por revisão.
- **Escopo — fazer:**
  1. (G02-H14) Se aprovado: definir escopo (site, API pública, isolamento entre organizações) e janela com cópia de teste.
  2. (B06-SC21) Definir escopo, ambiente e data do teste externo.
  3. (B06-SC21) Acrescentar em CONTRIBUTING.md quem revisa e em quanto tempo.
- **Escopo — NÃO fazer:** Não publicar o relatório no repositório, que é público; Não testar contra produção sem autorização por escrito do dono e dos fornecedores.
- **Arquivos/objetos esperados:** `CONTRIBUTING.md`, `SECURITY.md`, `public/.well-known/security.txt`, `docs/GAPS-ENTERPRISE.md`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] ls docs | grep -i pentest → relatório ou contrato datado; grep -ni 'prazo de revis' CONTRIBUTING.md → 1 linha
  - [ ] Relatório recebido e cada achado com PR ou aceite registrado
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Inventário atualizado: B06-SC21, G02-H14 → resolvido (E198)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E199 — Conferir de novo só os itens tocados

- **Rastreio:** todos os IDs em aberto (matriz)
- **Onda / ordem:** onda 9 · depois de E191–E198 · paralelizável com nenhuma
- **Objetivo de negócio:** nenhum item é dado como pronto só porque a PR entrou.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** os 276 IDs da matriz de rastreabilidade; retrato reconferido em 25/12 no HEAD `08d9a419`.
- **Escopo — fazer:**
  1. Reexecutar o checklist de cada ID marcado como resolvido, no estado final da main e da produção.
  2. Reabrir na matriz o que não passar.
- **Escopo — NÃO fazer:** não corrigir o que reprovar: reabrir a etapa de origem.
- **Arquivos/objetos esperados:** só o registro neste plano.
- **Checklist de conclusão:**
  - [ ] Para cada ID: comando do checklist reexecutado na main e saída anexada
  - [ ] Itens reprovados reabertos na matriz com o motivo
  - [ ] Resultado registrado no plano + decisão de fluxo (seguir / fechar item)
- **Evidência a anexar:** saída das leituras, com data · **Rollback:** não se aplica: só leitura · **Se travar:** registrar aqui e parar (regra 11).

### E200 — Reconciliar o inventário e entregar o relatório final de cobertura

- **Rastreio:** todos os IDs em aberto (matriz)
- **Onda / ordem:** onda 9 · depois de E199 · paralelizável com nenhuma
- **Objetivo de negócio:** o dono recebe a conta fechada do que foi feito.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** os 276 IDs da matriz de rastreabilidade; retrato reconferido em 25/12 no HEAD `08d9a419`.
- **Escopo — fazer:**
  1. Fechar a situação final de cada ID na matriz.
  2. Escrever em `docs/plano-execucao-2026-12-25/` o relatório com totais por onda, decisões sem resposta e pendências.
- **Escopo — NÃO fazer:** nada além dos itens do rastreio; não refatorar o que funciona.
- **Arquivos/objetos esperados:** ⚠️ confirmar na execução.
- **Checklist de conclusão:**
  - [ ] Todo ID da matriz com situação final: resolvido, bloqueado por decisão ou descartado com motivo
  - [ ] Totais do relatório = total de linhas da matriz
  - [ ] CI verde e PR mergeada na `main`
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).
