# Fechamento — E191 a E193

Objetivo da onda: documentos, inventário e números batem com o que está no ar. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

```mermaid
graph LR
  E190 --> E191 & E192 & E193 & E194 & E195 & E196 & E198
  E156 --> E197
  E191 --> E199
  E192 --> E199
  E193 --> E199
  E194 --> E199
  E195 --> E199
  E196 --> E199
  E197 --> E199
  E198 --> E199
  E199 --> E200
```

### E191 — Corrigir as instruções dos agentes e o guia de serviços externos

- **Rastreio:** A-164, I05-S3, I07-102, O23-gmaps-places-search, I05-L1, C-06, A-085
- **Onda / ordem:** onda 9 · depois de E190 · paralelizável com E193–E195, E198
- **Objetivo de negócio:** o próximo agente começa com a informação certa.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-164 (`12` §4.10): Instruções dos agentes (AGENTS.md e guias) com fatos errados · I05-S3 (`05`): Guia de serviços externos apresenta um retrato de agosto · I07-102 (`07`): Guia de integrações externas descreve o estado de meses (…) · O23-gmaps-places-search (`auditoria-orfaos/2026-12-23`): Função antiga de busca paga no Google pode continuar no ar · I05-L1 (`05`): Guia da Lusha manda configurar segredo na Lovable · C-06 (`13`): Documento de fontes ainda diz que o espelho não foi aplicado · A-085 (`12` §4.4): Sobras do Bitrix24 depois da substituição pelo funil próprio
- **Escopo — fazer:**
  1. (A-164) Corrigir AGENTS.md nas linhas listadas, trocando número fixo por comando que mede ou por link ao retrato.
  2. (A-164) Corrigir docs/agentes/banco.md (ledger existe, 501 = 501) e remover a regra 6 obsoleta.
  3. (A-164) Corrigir github-ci.md, regras-dominio.md e mapa-repo.md.
  4. (A-164) Refazer a tabela de docs/agentes/servicos-externos.md com as integrações de hoje (Salesforce, Pipedrive, WhatsApp/Twilio, agenda; sem Bitrix e sem gmaps-places-search).
  5. (A-164) Rodar node scripts/ci/check-claude-md-integrity.mjs.
  6. (I05-S3) Refazer a tabela 'Quem está vivo de verdade' com os números do retrato e corrigir a seção de testes conforme `vitest.config.ts`.
  7. (I05-S3) Trocar contagens fixas por referência ao retrato gerado.
  8. (I07-102) Reescrever a tabela com data e fonte (retrato), trocar Bitrix pelo funil próprio e remover contagens que envelhecem.
  9. (I07-102) Corrigir as seções de simulação e de testes, e as linhas 70 e 106 de regras-dominio.md.
  10. (O23-gmaps-places-search) Corrigir docs/agentes/servicos-externos.md:26 para gmaps-proxy.
  11. (I05-L1) Corrigir a seção de configuração (segredos no projeto Supabase), as linhas de `first_name` e `enrichment_status` e o status do topo.
  12. (C-06) Atualizar as 3 linhas da tabela (177-181) com o estado de hoje: aplicada, publicada e agendada, citando o job 191.
  13. (A-085) PR 1 (docs): tirar o Bitrix como integração viva de AGENTS.md, docs/agentes/* e docs/validation-inventory.md; marcar a tabela §1 do PLANO_REMOCAO como histórica.
- **Escopo — NÃO fazer:** nada além dos itens do rastreio; não refatorar o que funciona.
- **Arquivos/objetos esperados:** `AGENTS.md`, `.github/workflows/ci.yml`, `scripts/ci/check-claude-md-integrity.mjs`, `docs/agentes/banco.md`, `docs/agentes/github-ci.md`.
- **Checklist de conclusão:**
  - [ ] grep -nE '241 migrations|376 linhas|8\.3\.8|Tailwind 3|Bitrix \(Oracle\)|npm install --legacy' AGENTS.md -> vazio
  - [ ] grep -rnE 'ci.yml. morto|corrompidos em base64|Não existe ledger|oracle-push-bitrix' docs/agentes -> vazio
  - [ ] node scripts/ci/check-claude-md-integrity.mjs -> exit 0
  - [ ] Lista de edge functions do projeto não contém gmaps-places-search
  - [ ] rg -n 'gmaps-places-search/index.ts' docs/agentes → 0 linhas
  - [ ] rg -il bitrix src supabase/functions -g '!**/types.ts' -> só retired.txt depois da PR 3
  - [ ] select count(*) from lusha_contacts where bitrix_contact_id is not null or bitrix_card_id is not null -> 0 antes da PR 4
  - [ ] select count(*) from information_schema.columns where table_schema='public' and column_name like '%bitrix%' -> 0 depois da PR 4
  - [ ] rg -n 'não aplicada' docs/estado/06-fontes-de-entidades.md -> 0
  - [ ] rg -n 'Lovable Settings|GENERATED' docs/LUSHA-INTEGRATION.md -> 0
  - [ ] rg -n 'oracle-push-bitrix|gmaps-places-search|nenhum cron, nenhum chamador' docs/agentes/servicos-externos.md -> 0
  - [ ] grep -nE 'oracle-push-bitrix/index|gmaps-places-search/index|nenhum cron, nenhum chamador|morto' docs/agentes/servicos-externos.md docs/agentes/regras-dominio.md → vazio
  - [ ] node scripts/ci/check-claude-md-integrity.mjs → OK
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Inventário atualizado: todos os IDs do rastreio → resolvido (E191)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E192 — Corrigir README, estado atual e dicionário de dados

- **Rastreio:** A-165, C-07, A-173, A-043
- **Onda / ordem:** onda 9 · depois de E190 · paralelizável com E193–E196
- **Objetivo de negócio:** o dono lê números de hoje.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-165 (`12` §4.10): README e documentos-guia com contagens velhas · C-07 (`13`): README e ESTADO_ATUAL com números de outra época · A-173 (`12` §4.10): Documento de tabelas principais incompleto e com hospedagem (…) · A-043 (`12` §4.2): Extensões do banco sem documentação.
- **Escopo — fazer:**
  1. (A-165) Reescrever §1, §2 e §9 de docs/ESTADO_ATUAL.md com os números de hoje e a fonte de cada um; mover o texto de 21/11 para seção histórica.
  2. (A-165) Corrigir README.md (tabelas, RLS por organização, Vercel + Supabase, cobertura real de Zod).
  3. (A-165) Pôr cabeçalho de documento histórico em docs/FUNCIONALIDADES.md.
  4. (A-165) Atualizar docs/DATA_DICTIONARY.md com os números e as 16 tabelas ausentes.
  5. (C-07) Executar junto com a A-165: trocar os números por referência ao retrato gerado (docs/contexto/supabase/README.md na branch contexto) e corrigir arquitetura e isolamento por organização.
  6. (A-173) Trocar docs/schema-tabelas-principais.md por índice curto com link ao retrato da branch contexto.
  7. (A-173) Acrescentar as 16 tabelas em docs/DATA_DICTIONARY.md.
  8. (A-173) Conferir quem cita o arquivo (AGENTS.md, docs/agentes/banco.md:146-147) e ajustar os links.
  9. (A-043) Acrescentar a seção Extensões em docs/DATA_DICTIONARY.md com as 8, versão, esquema e uso.
  10. (A-043) Registrar ali que particionamento fica suspenso até o limite de partition_policies ser atingido.
- **Escopo — NÃO fazer:** Não copiar para a main o retrato gerado; só linkar; Não abrir etapa separada da A-165. Não fixar números novos à mão: envelhecem de novo; Não editar arquivos gerados da branch contexto; Não particionar tabela nem remover a tela de políticas.
- **Arquivos/objetos esperados:** `docs/ESTADO_ATUAL.md`, `README.md`, `docs/FUNCIONALIDADES.md`, `docs/DATA_DICTIONARY.md`, `docs/schema-tabelas-principais.md`.
- **Checklist de conclusão:**
  - [ ] grep -cE 'pg_cron|pg_net|pg_stat_statements|pg_trgm|pgcrypto|plpgsql|supabase_vault|uuid-ossp' docs/DATA_DICTIONARY.md → ≥ 8
  - [ ] grep -nE '12 tabelas|isolamento por .user_id.' README.md docs/FUNCIONALIDADES.md | grep -vi hist -> vazio
  - [ ] grep -cE '^- \*\*(281 migrations|96 tabelas|59 Edge)' docs/ESTADO_ATUAL.md -> 0
  - [ ] grep -c 'Lovable Cloud' docs/schema-tabelas-principais.md -> 0
  - [ ] para cada arquivo de tables/public, grep do nome em docs/DATA_DICTIONARY.md -> 0 ausentes
  - [ ] rg -n '12 tabelas|103 testes|user_id = auth.uid' README.md -> 0
  - [ ] rg -n '96 tabelas|220|1\.313' docs/ESTADO_ATUAL.md -> 0 fora de trecho marcado como histórico
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Inventário atualizado: A-043, A-165, A-173, C-07 → resolvido (E192)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E193 — Corrigir guias de migration, automação local e registro de mudanças

- **Rastreio:** A-178, I07-59, I07-65, I07-79, A-151, A-185
- **Onda / ordem:** onda 9 · depois de E190 · paralelizável com E191, E192, E194, E195
- **Objetivo de negócio:** ninguém aplica mudança no banco por um roteiro que não existe.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-178 (`12` §4.10): Modelo de migration manda usar canal da Lovable (morto) · I07-59 (`07`): Runbook de migrations descreve um fluxo que não existe mais · I07-65 (`07`): Modelo de migration não fala da lista obrigatória de (…) · I07-79 (`07`): Tabela de scripts da automação local está incompleta · A-151 (`12` §4.8): Rotina noturna local e trava de pasta sem prova · A-185 (`12` §4.10): Registro de mudanças parado desde julho
- **Escopo — fazer:**
  1. (A-178) Reescrever o cabeçalho do modelo com o fluxo real e o aviso de que merge aplica em produção.
  2. (I07-59) Reescrever §1, §2, §3.3, §3.4, §5 e §6 com o fluxo real e apontar para db-migrations.yml.
  3. (I07-59) Acrescentar no topo o aviso: merge na main = migration em produção.
  4. (I07-65) Acrescentar os 2 arquivos de lista ao passo a passo e a checagem is_org_member/has_org_role no exemplo.
  5. (I07-79) Gerar a tabela a partir de scripts/automation.config.json (script com modo --check) ou trocá-la por um link para o JSON.
  6. (A-151) Dono: rodar `systemctl --user status repo-maintenance.timer` e informar.
  7. (A-151) Ajustar docs/AUTOMACAO_LOCAL.md para ativo (com data) ou aposentado.
  8. (A-185) Escrever o resumo julho a dezembro por tema, com as PRs principais.
  9. (A-185) Definir regra única: gerar da lista de PRs mergeadas por script ou exigir linha na PR.
  10. (A-185) Registrar a regra em CONTRIBUTING.md.
- **Escopo — NÃO fazer:** nada além dos itens do rastreio; não refatorar o que funciona.
- **Arquivos/objetos esperados:** `docs/runbooks/migration-template.md`, `.github/workflows/db-migrations.yml`, `docs/runbooks/migrations.md`, `scripts/check-security-definer.sh`, `scripts/automation.config.json`.
- **Checklist de conclusão:**
  - [ ] grep -c 'canal interno do Lovable' docs/runbooks/migration-template.md -> 0
  - [ ] grep -c '2026-12' CHANGELOG.md -> maior que 0
  - [ ] systemctl --user is-active repo-maintenance.timer → active, ou documento marcado como aposentado
  - [ ] grep -nE 'pendente de aprovação|sem revisão humana' docs/runbooks/migrations.md → vazio
  - [ ] grep -c 'security-definer-allowlist' docs/runbooks/migration-template.md → ≥1
  - [ ] Colar o exemplo numa migration de teste local → check-security-definer.sh passa
  - [ ] Comparação de `git ls-files scripts` com a tabela → 0 faltando, ou tabela removida
  - [ ] node scripts/automation.mjs doctor --static → ok
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Inventário atualizado: A-178, A-185, A-151, I07-59, I07-65, I07-79 → resolvido (E193)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).
