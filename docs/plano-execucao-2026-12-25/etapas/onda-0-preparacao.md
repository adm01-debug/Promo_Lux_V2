# Preparação — E001 a E005

Objetivo da onda: confirmar que o retrato da auditoria ainda vale e que os acessos existem antes de mexer em qualquer coisa. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

```mermaid
graph LR
  E001 --> E002
  E002 --> E003 & E004 & E005
```

### E001 — Reconferir o HEAD da main e marcar os itens que outra pessoa já resolveu

- **Rastreio:** todos os IDs em aberto (matriz)
- **Onda / ordem:** onda 0 · depois de nenhuma · paralelizável com nenhuma
- **Objetivo de negócio:** ninguém gasta uma etapa com problema que já foi corrigido.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** os 276 IDs da matriz de rastreabilidade; retrato reconferido em 25/12 no HEAD `08d9a419`.
- **Escopo — fazer:**
  1. Listar commits e arquivos mudados na main desde `08d9a419`.
  2. Cruzar os arquivos com a coluna Arquivos das etapas e marcar na matriz o que precisa ser reconferido.
- **Escopo — NÃO fazer:** não corrigir o que reprovar: reabrir a etapa de origem.
- **Arquivos/objetos esperados:** só o registro neste plano.
- **Checklist de conclusão:**
  - [ ] `git log --oneline 08d9a419..origin/main` anexado
  - [ ] Cada item cujo arquivo mudou marcado `🔄 revalidar` na matriz, ou `resolvido por terceiros` com o commit que prova
  - [ ] Resultado registrado no plano + decisão de fluxo por item (seguir para a etapa da matriz / fechar item)
- **Evidência a anexar:** saída das leituras, com data · **Rollback:** não se aplica: só leitura · **Se travar:** registrar aqui e parar (regra 11).

### E002 — Confirmar acessos: conector do GitHub, banco, painel do Supabase e Vercel

- **Rastreio:** A-010, A-026, A-138, A-149, A-160, G02-G11
- **Onda / ordem:** onda 0 · depois de E001 · paralelizável com nenhuma
- **Objetivo de negócio:** as etapas que dependem de painel não param no meio por falta de acesso.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-010 (`12` §4.1): Cadastro aberto ou fechado no Supabase Auth · A-026 (`12` §4.1): Bloqueio de senha vazada: estado desconhecido · A-138 (`12` §4.8): Recuperação após desastre nunca foi ensaiada · A-149 (`12` §4.8): Retrato do banco sem funções publicadas nem configuração de (…) · A-160 (`12` §4.9): Prazo de 90 dias do backup após exclusão não comprovado · G02-G11 (`02`): Notificação push depende de chave no build da Vercel.
- **Escopo — fazer:**
  1. Testar um acesso de leitura em cada sistema.
  2. Anotar quais leituras só o dono consegue fazer no painel e pedir todas de uma vez.
- **Escopo — NÃO fazer:** não corrigir o que reprovar: reabrir a etapa de origem.
- **Arquivos/objetos esperados:** só o registro neste plano.
- **Checklist de conclusão:**
  - [ ] `select 1` pelo conector do banco → 1
  - [ ] Listagem de PRs abertas do repositório devolve resposta
  - [ ] Para painel do Supabase Auth, Backups e Vercel: `tem acesso` ou `só o dono` anotado por item
  - [ ] Resultado registrado no plano + decisão de fluxo por item (seguir para a etapa da matriz / fechar item)
- **Evidência a anexar:** saída das leituras, com data · **Rollback:** não se aplica: só leitura · **Se travar:** registrar aqui e parar (regra 11).

### E003 — Ler no painel a configuração de login, tempo real e servidor MCP

- **Rastreio:** A-010, A-026, B06-AU4, F01-F33, A-081, A-226
- **Onda / ordem:** onda 0 · depois de E002 · paralelizável com nenhuma
- **Objetivo de negócio:** o plano para de trabalhar com valor de configuração suposto.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-010 (`12` §4.1): Cadastro aberto ou fechado no Supabase Auth · A-026 (`12` §4.1): Bloqueio de senha vazada: estado desconhecido · B06-AU4 (`06`): Validade do código por e-mail e cadastro aberto sem (…) · F01-F33 (`01`): Login com Google não comprovado em produção · A-081 (`12` §4.4): Consentimento OAuth do servidor MCP pode estar morto · A-226: detalhe só no item da auditoria (`12` §4.1); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. (A-010) Dono informa ou tira print do valor de 'Allow new users to sign up'.
  2. (A-026) Conferir o valor no painel ou no advisor de segurança.
  3. (B06-AU4) No painel do Supabase Auth, ler validade do código, confirmação de e-mail e permissão de cadastro.
  4. (F01-F33) Conferir o provedor Google no painel de Auth.
  5. (A-081) Dono ou sessão com acesso ao painel: conferir Authentication > OAuth Server e a URL de consentimento.
  6. (A-226) SELECT policyname FROM pg_policies WHERE schemaname='realtime' em produção, para confirmar a ausência.
- **Escopo — NÃO fazer:** não corrigir o que reprovar: reabrir a etapa de origem.
- **Arquivos/objetos esperados:** `src/hooks/useLoginForm.ts`, `supabase/config.toml`, `docs/auth.md`, `src/App.tsx`, `src/pages/OAuthConsent.tsx`.
- **Checklist de conclusão:**
  - [ ] Tabela com os 6 valores lidos, data e quem leu, anexada ao plano
  - [ ] Para cada item, próxima etapa ou fechamento definido
  - [ ] Resultado registrado no plano + decisão de fluxo por item (seguir para a etapa da matriz / fechar item)
- **Evidência a anexar:** saída das leituras, com data · **Rollback:** não se aplica: só leitura · **Se travar:** registrar aqui e parar (regra 11).

### E004 — Medir no banco os números que decidem as etapas condicionais

- **Rastreio:** A-024, A-038, A-039, A-113, I05-O1, A-144
- **Onda / ordem:** onda 0 · depois de E002 · paralelizável com nenhuma
- **Objetivo de negócio:** cada correção de dado começa com o tamanho real do problema.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-024: detalhe só no item da auditoria (`12` §4.1); reconfirmar antes de mexer. · A-038 (`12` §4.2): Regra de moeda dos negócios nunca validada nos dados antigos · A-039 (`12` §4.2): Origem, categoria e etapa aceitam qualquer texto · A-113 (`12` §4.6): Empresas marcadas como enriquecidas sem dado, antes da (…) · I05-O1 (`05`): Validade dos acessos de Lusha, LeadContact e LinkedIn não (…) · A-144 (`12` §4.8): Falha das chamadas agendadas agora é visível, mas o aviso (…)
- **Escopo — fazer:**
  1. (A-024) Contar linhas com organization_id nulo por tabela em produção.
  2. (A-038) Consultar moedas fora da lista (só leitura).
  3. (A-039) Medir em produção: valores distintos das 3 colunas candidatas.
  4. (A-113) Medir por consulta de leitura quantas empresas têm enriched=true sem CNPJ e sem e-mail, telefone, setor e funcionários.
  5. (I05-O1) Ler a última foto de cada serviço em `vault_cookie_snapshots`.
  6. (A-144) Abrir o painel de rotinas (7 dias) e registrar a taxa atual por rotina.
- **Escopo — NÃO fazer:** não corrigir o que reprovar: reabrir a etapa de origem.
- **Arquivos/objetos esperados:** `supabase/migrations/20261202060200_deals_currency_lista.sql`, `src/components/lux/CompaniesView.tsx`, `supabase/functions/vault-cookie-health/index.ts`, `docs/ORACLE_V2.md`, `src/components/lux/monitoring/RotinasHttpPanel.tsx`.
- **Checklist de conclusão:**
  - [ ] Seis consultas de leitura e resultados anexados, sem dado pessoal
  - [ ] Para cada item com contagem 0, etapa condicional marcada como fechada
  - [ ] Resultado registrado no plano + decisão de fluxo por item (seguir para a etapa da matriz / fechar item)
- **Evidência a anexar:** saída das leituras, com data · **Rollback:** não se aplica: só leitura · **Se travar:** registrar aqui e parar (regra 11).

### E005 — Conferir segredos só pelo nome, a chave de push da Vercel e o site antigo

- **Rastreio:** I05-S6, G02-G11, DPEN-S5-3
- **Onda / ordem:** onda 0 · depois de E002 · paralelizável com nenhuma
- **Objetivo de negócio:** descobre se há simulador ligado ou site velho no ar sem expor nenhum valor.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** I05-S6 (`05`): Não se sabe se há simulador ligado em produção · G02-G11 (`02`): Notificação push depende de chave no build da Vercel. · DPEN-S5-3 (`docs/pendencias`): Site antigo da Lovable ainda pode estar no ar
- **Escopo — fazer:**
  1. (I05-S6) Listar os nomes de segredos do projeto e confirmar que nenhum *_MOCK_* existe.
  2. (G02-G11) Conferir a variável no projeto promo-lux-v2 da Vercel (produção) e republicar se faltar.
  3. (DPEN-S5-3) Conferir se o endereço antigo ainda responde.
- **Escopo — NÃO fazer:** Não exibir valores. Não apagar segredo sem o dono; Nunca colocar a chave privada VAPID em variável com prefixo VITE_; Não apagar o projeto antes de resolver a chave de IA. Acesso que falta: painel da Lovable.
- **Arquivos/objetos esperados:** `docs/agentes/servicos-externos.md`, `supabase/functions/_shared/hiker-client.ts`, `supabase/functions/_shared/apify-gateway.ts`, `docs/edge-functions.md`, `src/lib/push-notifications.ts`.
- **Checklist de conclusão:**
  - [ ] Lista de nomes de segredos conferida, sem nenhum valor copiado
  - [ ] Resposta HTTP do endereço antigo registrada
  - [ ] Resultado registrado no plano + decisão de fluxo por item (seguir para a etapa da matriz / fechar item)
- **Evidência a anexar:** saída das leituras, com data · **Rollback:** não se aplica: só leitura · **Se travar:** registrar aqui e parar (regra 11).
