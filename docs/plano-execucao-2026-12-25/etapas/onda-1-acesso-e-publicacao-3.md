# Onda 1: Publicação presa e acesso indevido — E024 a E033

Objetivo da onda: o que já foi corrigido chega à produção e cada pessoa só vê e altera o que é dela. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

### E024 — Permitir tempo real só em canais privados

- **Rastreio:** A-226
- **Onda / ordem:** onda 1 · depois de E003 · paralelizável com E011, E014, E016, E018
- **Objetivo de negócio:** ninguém de fora escuta avisos internos.
- **Tipo:** config · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D13
- **Contexto mínimo:** A-226: detalhe só no item da auditoria (`12` §4.1); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. Desligar 'Allow public access' em Realtime Settings ou, se ficar ligado, migration recriando a regra.
  2. Teste em src/integrations/supabase/__tests__/realtimeChannels.test.ts que reprove broadcast/presence sem canal privado.
  3. Atualizar docs/adr/004-private-realtime-channels.md.
- **Escopo — NÃO fazer:** Não mexer nas 6 tabelas publicadas nem nos canais atuais.
- **Arquivos/objetos esperados:** `src/integrations/supabase/__tests__/realtimeChannels.test.ts`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Consulta acima → 1 policy, ou painel com acesso público desligado
  - [ ] Vitest realtimeChannels → verde
  - [ ] Ajuste aplicado e valor lido depois, com data
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-226 → resolvido (E024)
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** voltar ao valor anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

### E025 — Corrigir a restrição por IP para endereços IPv6

- **Rastreio:** A-020
- **Onda / ordem:** onda 1 · depois de E001 · paralelizável com E032
- **Objetivo de negócio:** a trava por IP deixa de liberar endereço de fora do bloco.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-020: detalhe só no item da auditoria (`12` §4.1); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. Migration: ip_in_cidr passa a usar inet (_ip::inet <<= _cidr::inet) com tratamento de erro.
- **Escopo — NÃO fazer:** Não ligar a restrição em nenhuma empresa.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo).
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] `SELECT ip_in_cidr('2001:db80::1','2001:db8::/32')` → f
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em A-020
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E026 — Aplicar a restrição por IP por empresa e em todas as regras

- **Rastreio:** A-020
- **Onda / ordem:** onda 1 · depois de E008, E025 · paralelizável com nenhuma
- **Objetivo de negócio:** uma empresa que usa a trava não bloqueia as outras.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D14
- **Contexto mínimo:** A-020: detalhe só no item da auditoria (`12` §4.1); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. Migration: is_org_member, has_org_role e has_role avaliam o bloqueio da organização consultada, não de todas.
  2. Trocar as 15 policies cruas por is_org_member/has_org_role.
  3. Bloco no check-auth-gates.sql: IPv6 dentro e fora do prefixo e usuário em duas organizações.
- **Escopo — NÃO fazer:** Não ligar a restrição em nenhuma empresa.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `scripts/sql/check-auth-gates.sql`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] SELECT ip_in_cidr('2001:db8:1::5','2001:db8::/32') → t
  - [ ] SELECT ip_in_cidr('2001:db80::1','2001:db8::/32') → f
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-020 → resolvido (E026)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E027 — Fechar o cadastro livre e manter a entrada por convite

- **Rastreio:** A-010, B06-AU4, C-11
- **Onda / ordem:** onda 1 · depois de E003 · paralelizável com E014, E016, E018, E020
- **Objetivo de negócio:** só entra quem a empresa convidou, e vendedor não entra por engano.
- **Tipo:** config · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D10
- **Contexto mínimo:** A-010 (`12` §4.1): Cadastro aberto ou fechado no Supabase Auth · B06-AU4 (`06`): Validade do código por e-mail e cadastro aberto sem (…) · C-11 (`13`): Nada impede um vendedor de usar o Lux
- **Escopo — fazer:**
  1. (A-010) Se a resposta for fechar: desligar no painel e garantir que o aceite de convite crie a conta por edge com service_role.
  2. (A-010) Esconder o cadastro livre em src/hooks/useLoginForm.ts e na tela de login, mantendo o caminho do convite.
  3. (A-010) Registrar o valor em docs/prod-readiness.md.
  4. (B06-AU4) Corrigir o que divergir e trocar em docs/auth.md os ✅ por valor e data medidos.
  5. (C-11) Dono: confirmar a regra e quem pode convidar.
  6. (C-11) Conferir a lista de membros da organização e remover quem for vendedor, com o OK do dono.
  7. (C-11) Escrever a regra em docs/contexto/regras/manual/ (junto com a A-115).
- **Escopo — NÃO fazer:** Não desligar antes de provar que o convite ainda cria conta; Bloqueio de senha vazada é do A-026 e a coleta automática da configuração é do A-149; Não renomear o papel sdr nem mudar a RLS por causa disso.
- **Arquivos/objetos esperados:** `src/hooks/useLoginForm.ts`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] GET /v1/projects/<ref>/config/auth → mailer_otp_exp ≤ 3600, mailer_autoconfirm=false, disable_signup com o valor decidido
  - [ ] select role, count(*) from organization_members group by role -> conferido pelo dono
  - [ ] GET https://<projeto>.supabase.co/auth/v1/settings com a chave pública → campo disable_signup com o valor decidido
  - [ ] Ajuste aplicado e valor lido depois, com data
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: B06-AU4, C-11, A-010 → resolvido (E027)
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** voltar ao valor anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

### E028 — Preparar os testes automáticos para o login com verificação antirrobô

- **Rastreio:** A-021
- **Onda / ordem:** onda 1 · depois de E003 · paralelizável com E016, E018, E020, E021
- **Objetivo de negócio:** ligar a proteção não derruba os testes.
- **Tipo:** teste · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-021 (`12` §4.1): O código está na main e desligado sem VITE_TURNSTILE_SITE_KEY. Falta, nesta ordem: criar a chave do Turnstile, pôr na Vercel e publicar, ligar o CAPTCHA no Supabase Auth.
- **Escopo — fazer:**
  1. PR: adaptar e2e/helpers/supabase.ts e e2e/dlq-web-smoke.spec.ts para entrar com credencial de servidor.
- **Escopo — NÃO fazer:** Nunca ligar o CAPTCHA no Supabase antes de publicar o site com a chave: tranca todos para fora.
- **Arquivos/objetos esperados:** `e2e/helpers/supabase.ts`, `e2e/dlq-web-smoke.spec.ts`, `src/lib/turnstile.ts`, `src/hooks/useLoginForm.ts`, `supabase/functions/rls-tests/_fixtures.ts`.
- **Checklist de conclusão:**
  - [ ] Suíte E2E verde com a verificação simulada
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Matriz atualizada: parte desta etapa feita em A-021
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E029 — Ligar a verificação antirrobô e o bloqueio de senha vazada

- **Rastreio:** A-021, A-026
- **Onda / ordem:** onda 1 · depois de E028 · paralelizável com E018, E020–E022
- **Objetivo de negócio:** robô não testa senha em massa e senha já vazada não é aceita.
- **Tipo:** config · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D11
- **Contexto mínimo:** A-021 (`12` §4.1): O código está na main e desligado sem VITE_TURNSTILE_SITE_KEY. Falta, nesta ordem: criar a chave do Turnstile, pôr na Vercel e publicar, ligar o CAPTCHA no Supabase Auth. · A-026 (`12` §4.1): Ler e, se desligado, ligar 'Leaked password protection' no painel do Supabase (Authentication > Password security). Última prova é de 05/12, desligado.
- **Escopo — fazer:**
  1. (A-021) Dono cria o site no Turnstile e cadastra VITE_TURNSTILE_SITE_KEY na Vercel; novo deploy.
  2. (A-021) Conferir a verificação aparecendo no login de produção.
  3. (A-021) Ligar o CAPTCHA no Supabase Auth com a chave secreta.
  4. (A-021) Testar login, cadastro e recuperação de senha.
  5. (A-026) Ligar a opção.
  6. (A-026) Garantir mensagem clara no cadastro e na troca de senha.
  7. (A-026) Registrar em docs/prod-readiness.md.
- **Escopo — NÃO fazer:** Nunca ligar o CAPTCHA no Supabase antes de publicar o site com a chave: tranca todos para fora; Não forçar troca de senha de quem já usa o sistema.
- **Arquivos/objetos esperados:** `src/lib/turnstile.ts`, `src/hooks/useLoginForm.ts`, `e2e/helpers/supabase.ts`, `e2e/dlq-web-smoke.spec.ts`, `supabase/functions/rls-tests/_fixtures.ts`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] POST /auth/v1/token?grant_type=password sem comprovante → erro captcha_failed
  - [ ] Login pela tela com conta de teste → entra
  - [ ] Advisor de segurança do Supabase → sem 'auth_leaked_password_protection'
  - [ ] Ajuste aplicado e valor lido depois, com data
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-021, A-026 → resolvido (E029)
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** voltar ao valor anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

### E030 — Ligar de verdade ou esconder o botão de login com Google

- **Rastreio:** F01-F33
- **Onda / ordem:** onda 1 · depois de E003 · paralelizável com E020–E023
- **Objetivo de negócio:** ninguém clica num botão de entrada que falha.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D15
- **Contexto mínimo:** F01-F33 (`01`): O botão deixou de usar o serviço da Lovable e chama o Supabase direto, com aviso claro se estiver desligado. Falta saber se o provedor Google está ligado no projeto.
- **Escopo — fazer:**
  1. Se ligado: fazer um login real; se desligado: esconder o botão por configuração.
- **Escopo — NÃO fazer:** Não criar credencial OAuth nova sem o dono.
- **Arquivos/objetos esperados:** `src/hooks/useLoginForm.ts`.
- **Checklist de conclusão:**
  - [ ] Login real com Google termina na tela inicial, ou o botão não aparece
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: F01-F33 → resolvido (E030)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E031 — Transferir campanhas junto com a carteira e avisar antes de remover um membro

- **Rastreio:** G02-A7
- **Onda / ordem:** onda 1 · depois de E001 · paralelizável com nenhuma
- **Objetivo de negócio:** quem sai da empresa não deixa campanha nem cliente sem responsável.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** G02-A7: detalhe só no item da auditoria (`02`); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. Migration: incluir campaigns em reatribuir_registros e aceitar origem que já saiu, desde que existam registros dela na organização.
  2. OrganizationsView.tsx: no diálogo de remover membro, mostrar a contagem de registros e oferecer 'Transferir antes' reutilizando TransferRecordsDialog.tsx.
  3. Migration: trocar o dono da organização só pela rotina `transferir_propriedade`.
  4. Teste de RLS e teste de componente do novo fluxo.
- **Escopo — NÃO fazer:** Não transferir nada automaticamente na remoção: a pessoa escolhe o destino.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `src/components/lux/OrganizationsView.tsx`, `src/components/lux/organizations/TransferRecordsDialog.tsx`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Função em produção: definição de reatribuir_registros contém 'public.campaigns' → verdadeiro
  - [ ] Teste de RLS: troca de dono fora da rotina → recusada
  - [ ] Transferir de ex-membro com 1 empresa privada → retorno 'empresas': 1
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: G02-A7 → resolvido (E031)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E032 — Aplicar a decisão sobre deixar o repositório privado

- **Rastreio:** A-027
- **Onda / ordem:** onda 1 · depois de E002 · paralelizável com E021–E023, E025
- **Objetivo de negócio:** código e documentos internos deixam de ficar à vista de qualquer pessoa.
- **Tipo:** config · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D09
- **Contexto mínimo:** A-027 (`12` §4.1): Nada técnico pendente; só manter ou mudar a decisão. O repositório segue público, e a branch contexto publica também o desenho do banco (regras, funções, permissões).
- **Escopo — fazer:**
  1. Dono decide.
  2. Se privado: conferir consumo mensal de Actions e o acesso do job db-guards à imagem do ghcr.
  3. Trocar a visibilidade e rodar CI, contexto e deploy uma vez.
- **Escopo — NÃO fazer:** Não trocar a visibilidade sem o sim do dono.
- **Arquivos/objetos esperados:** `.github/workflows/contexto.yml`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Depois da troca: CI, contexto e deploy rodam 1 vez com sucesso (runs anexados)
  - [ ] gh api repos/adm01-debug/Promo_Lux_V2 --jq .visibility → valor decidido
  - [ ] Ajuste aplicado e valor lido depois, com data
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-027 → resolvido (E032)
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** voltar ao valor anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

### E033 — Verificar a onda 1 em produção: login por convite, transferência de carteira, 1 função paga e 1 consulta negada por permissão

- **Rastreio:** todos os IDs da onda 1: A-137, A-084, O23-gmaps-places-search, A-145, A-001, A-015, A-014, A-009, A-008, A-017, A-018, A-166, R08-7, A-024, A-028, D12-S81-A028, A-226, A-020, A-010, B06-AU4, C-11, A-021, A-026, F01-F33, G02-A7, A-027
- **Onda / ordem:** onda 1 · depois de E006–E032 · paralelizável com nenhuma
- **Objetivo de negócio:** a onda só fecha quando o que já foi corrigido chega à produção e cada pessoa só vê e altera o que é dela.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** IDs e evidências estão nas etapas desta onda.
- **Escopo — fazer:**
  1. Exercitar em produção, só leitura ou com registro de teste, os comportamentos do título.
  2. Anexar as evidências e listar o que ficou bloqueado e por qual decisão.
- **Escopo — NÃO fazer:** não corrigir o que reprovar: reabrir a etapa de origem.
- **Arquivos/objetos esperados:** só o registro neste plano.
- **Checklist de conclusão:**
  - [ ] Etapas E006–E032: cada uma ✅ concluída ou ⛔ bloqueada com a decisão que falta
  - [ ] Uma evidência de produção por comportamento do título (query, request, run ou captura com data)
  - [ ] Nenhum erro novo dessas telas e funções em `client_error_reports` nas últimas 24 h
  - [ ] Resultado registrado no plano + decisão de fluxo (abrir a próxima onda / reabrir Exxx)
- **Evidência a anexar:** saída das leituras, com data · **Rollback:** não se aplica: só leitura · **Se travar:** registrar aqui e parar (regra 11).
