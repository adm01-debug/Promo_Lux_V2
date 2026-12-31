# 🛡️ Relatório de Conformidade LGPD — LUX IA

Este documento descreve as práticas de tratamento de dados pessoais na plataforma LUX IA, em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).

> **Regra deste documento (etapa 155 do `docs/qa/04-PLANO.md`):** cada afirmação aqui foi conferida contra o
> código e carrega evidência (`arquivo:linha`) ou a marca **NÃO VERIFICADO** com o motivo. Afirmação sem
> evidência não entra. A tabela de conferência está na seção 8.

## 1. Agentes de Tratamento
- **Controlador**: LUX IA (ou a organização contratante, no modelo multi-tenant).
- **Operadores**: são **onze**, não dois. A infraestrutura é Supabase (banco de dados e autenticação —
  projeto `pttzwlbidamibjssqiqb`) e Vercel (hospedagem do front em `https://promo-lux-v2.vercel.app`); os
  demais recebem dado por integração — Lusha, LeadContact, HikerAPI, Bright Data, Apify (enriquecimento de
  contato), CNPJá e Google Places (dado público de empresa), Google/Gmail API e Microsoft/Graph (caixa de
  e-mail do cliente), HubSpot (CRM do cliente) e o **gateway de IA da Lovable** (`ai.gateway.lovable.dev`,
  modelo `google/gemini-2.5-flash` — `supabase/functions/_shared/llm-config.ts:17`). A ficha de cada um,
  com o dado exato que o sistema envia, está em `docs/LGPD-DPA.md`. A Lovable deixou de ser operadora de
  **hospedagem** (ambiente legado, pacote de maio/2026 apontando para projeto Supabase extinto —
  `docs/agentes/lovable-deploy.md`), mas segue operadora como gateway de IA.
- **DPO (Encarregado)**: **Abner** — `ti@promobrindes.com.br`. Nome e contato estão publicados na
  página pública de privacidade, `https://promo-lux-v2.vercel.app/privacidade` (`src/pages/PrivacyPolicy.tsx`,
  rota `/privacidade` em `src/App.tsx`, alcançável pelo aviso de aceite do login —
  `src/components/lux/auth/LoginCard.tsx`). O canal geral de atendimento continua em
  `ti@promobrindes.com.br` (`src/components/lux/ErrorBoundary.tsx:102`,
  `src/components/lux/command-palette/commandPaletteData.ts:63`), endereço centralizado em
  `src/lib/helpLinks.ts` desde a PR #532 — o domínio `lux-ai.com.br` não resolve.
  **Art. 41, §1 da LGPD:** com o nome do encarregado publicado, o requisito de identidade *e* contato está
  cumprido. O endereço `dpo@lux-ia.com.br` do rascunho original **segue fora do documento**: não há
  evidência de que a caixa exista; o contato divulgado é o que o controlador informou.
  Ao mudar o encarregado, mude nos dois lugares (este arquivo e `src/pages/PrivacyPolicy.tsx`).

## 1.1. Documentos que completam este relatório

| Documento | Para que serve |
|---|---|
| `docs/LGPD-ROPA.md` | **Registro das operações** (art. 37): 11 operações com titulares, dados, finalidade, base legal, tabela, retenção e operador — inventário medido no banco em 2026-12-07 |
| `docs/LGPD-DPA.md` | **Operadores** (art. 39): o que o sistema envia de fato a cada um dos 11 destinos externos, com `arquivo:linha`, e as 8 cláusulas que o contrato assinado precisa ter |
| `docs/LGPD-DPIA.md` | **Avaliação de impacto** (art. 38): 10 riscos com probabilidade, impacto e o controle real; o que ainda está aberto |
| `docs/lgpd/registro-de-incidentes.md` | **Registro de incidentes** (art. 48 · Resolução CD/ANPD nº 15/2024): toda ocorrência com dado pessoal, comunicada ou não, mantida por 5 anos — o roteiro de comunicação à ANPD e aos titulares está em `docs/runbooks/INCIDENTE.md` §6.1 |

O documento abaixo continua sendo a **página do titular**: o que a plataforma faz e o que ela não faz.

## 2. Tipos de Dados Coletados
### 2.1. Dados de Usuários (B2C)
- Nome, E-mail, Senha (armazenada e verificada pelo Supabase Auth, nunca pela aplicação).
- Endereço IP e registros de acesso (`api_request_logs.ip_address` —
  `src/integrations/supabase/types.ts:229`; `campaign_events.ip_address`; `ip_allowlist` por organização).
- Metadados de uso da plataforma (trilha de auditoria em `audit_logs`: ator, tabela, registro, ação,
  estado anterior e posterior).

### 2.2. Dados de Prospecção (B2B) — Raspagem Google Maps
- Nome da empresa, Endereço, Telefone, E-mail corporativo (se público), Website, Setor.
- *Nota*: A raspagem foca em dados públicos de pessoas jurídicas. Caso dados de pessoas físicas (ex: proprietários) sejam coletados acidentalmente, aplicam-se as políticas de exclusão da seção 4.

## 3. Base Legal para o Tratamento
- **Execução de Contrato**: Para prestação do serviço de CRM e prospecção.
- **Legítimo Interesse**: Para melhoria da IA e segurança da plataforma.
- **Consentimento**: Para comunicações de marketing.

Base legal é decisão jurídica do controlador, não um fato do código: estas três linhas **não são
verificáveis no repositório** e valem como declaração do controlador.

## 4. Direitos dos Titulares
A plataforma LUX IA atende os titulares assim:

1. **Confirmação e Acesso**: o titular edita e vê o próprio perfil em Configurações; a exportação
   integral dos dados do titular é feita pelo administrador da organização, no painel de pedidos LGPD
   (`src/components/lux/settings/DsarPanel.tsx`, função `export_subject_data`).
   **Limite honesto:** a trilha de auditoria é visível ao **administrador** da organização, não a
   qualquer usuário — a regra de acesso de `audit_logs` restringe a leitura a administrador da própria
   organização (`supabase/migrations/20261126000000_audit_logs_escopo_organizacao.sql`).
2. **Correção**: edição de perfil a qualquer momento (`src/components/lux/SettingsView.tsx`), e pedido de
   retificação registrável no painel de pedidos LGPD.
3. **Eliminação / Anonimização**: Configurações › **"Excluir minha conta (LGPD)"**
   (`src/components/lux/settings/AccountDeletionPanel.tsx`). O que acontece, exatamente:
   - o titular confirma digitando `EXCLUIR MINHA CONTA` (a frase é validada também no banco, não só na
     tela) e o pedido abre o prazo legal de **30 dias**;
   - o pedido **não apaga nada no ato**: ele registra um pedido de esquecimento em cada organização da
     qual o titular participa, que o administrador atende no painel de pedidos LGPD;
   - **vencidos os 30 dias, a execução não depende mais de ninguém**: o cron diário
     `account-deletion-due-daily` chama `process_due_account_deletions(50)`, que apaga em cada organização
     que ainda não atendeu, fecha os pedidos espelhados e marca o pedido como concluído; titular sem
     organização tem o perfil global pseudonimizado pela mesma rodada. O recibo em `audit_logs` traz
     `executed_automatically: true` — `supabase/migrations/20261217190000_eliminacao_de_conta_executa_no_vencimento_a157.sql`
     (A-157, **aplicada em produção** — `process_due_account_deletions(integer)` existe no banco, conferido na E180 em 2026-12-27);
   - **enquanto estiver pendente, o próprio titular cancela** e a conta continua ativa;
   - o atendimento substitui nome, e-mail, telefone, URLs e payloads crus por tokens irreversíveis
     derivados de SHA-256, preservando o histórico de negócio e a prova de auditoria que a lei exige
     manter (LGPD art. 16) — `supabase/migrations/20261122250000_dsar_lgpd.sql`,
     `supabase/migrations/20261202084000_direito_eliminacao_conta.sql`.

   **O que este documento NÃO promete mais:** a versão anterior afirmava "remove permanentemente os dados
   (soft-delete por 30 dias, seguido de hard-delete)". Não existia nenhum botão, função ou rota de
   exclusão de conta no sistema, e o `hard-delete` de linhas não é o que a plataforma faz: a eliminação é
   por pseudonimização irreversível dos identificadores, que é o que a lei pede e o que preserva a
   auditoria obrigatória. Texto corrigido para descrever o comportamento real.
4. **Portabilidade**: exportação dos dados de prospecção em CSV pela tela de empresas
   (`src/components/lux/CompaniesView.tsx:141,310`) e em JSON pelo atendimento do pedido de portabilidade
   (`export_subject_data`).

## 5. Medidas de Segurança
- **Criptografia**: em repouso (AES-256) e em trânsito (TLS 1.3) — garantia da plataforma Supabase/Vercel.
  **NÃO VERIFICADO neste repositório**: é configuração do provedor, não há como comprovar pelo código.
- **Isolamento Multi-tenant**: as regras de acesso (RLS) escopam os dados por organização. Duas falhas
  reais de isolamento foram encontradas na auditoria e **corrigidas** no código versionado: a trilha de
  auditoria era legível entre organizações (`20261126000000_audit_logs_escopo_organizacao.sql`) e dois
  caches de enriquecimento eram legíveis por qualquer usuário logado
  (`20261126020000_caches_apollo_cnpj_sem_leitura_authenticated.sql`).
  **Ressalva obrigatória:** 11 políticas foram criadas com guarda por nome, o que impede afirmar pelo
  repositório qual regra vale em produção nessas tabelas (achado G14-3 em `docs/qa/03-ACHADOS.md`) — o
  estado efetivo em produção é **NÃO VERIFICADO**. Por isso a frase anterior ("RLS garante que uma
  organização nunca acesse dados de outra") foi substituída: ela era uma garantia absoluta que os fatos
  não sustentavam.
- **MFA (autenticação em duas etapas)**: disponível a qualquer usuário em Configurações
  (`src/components/lux/settings/MFASetup.tsx`). A **obrigatoriedade para administradores** existe como
  mecanismo desde a etapa 153 (`supabase/migrations/20261202085000_mfa_obrigatorio_administradores.sql`,
  `src/components/lux/auth/MfaEnrollmentGate.tsx`): com a política ligada, quem tem papel de
  administrador e não tem fator cadastrado é levado à tela de cadastro antes de usar o sistema.
  **A política está LIGADA em produção desde 2026-12-04** (`feature_flags.require_admin_mfa = true`, lido
  em `pttzwlbidamibjssqiqb`): o administrador sem fator verificado recebe `enrollment_required: true` da
  própria RPC e a aplicação o leva ao cadastro antes de usar o sistema. Desligar é o caminho de recuperação
  para o administrador que perder o dispositivo: `select public.set_require_admin_mfa_flag(false);` (a RPC
  só aceita ser chamada por quem tem papel `admin` de plataforma). A versão anterior deste documento
  afirmava "obrigatória para administradores" quando o sistema só exigia o código de quem já tinha
  cadastrado um fator por conta própria.
  **Desde a A-009 a exigência vale no servidor, não só na tela:** as políticas de escrita privilegiada de
  `feature_flags`, `api_keys`, `ip_allowlist`, `organization_invites`, `organization_members` e
  `organizations` chamam `public.aal2_quando_mfa_obrigatorio()`, então convidar gente, trocar papel de
  membro, criar chave de API, mexer na lista de IPs ou renomear/apagar a organização pela API direta exige
  sessão que passou pelo segundo fator — antes bastava a senha
  (`supabase/migrations/20261217200000_mfa_obrigatorio_nas_escritas_privilegiadas_a009.sql`, **aplicada em
  produção** — `aal2_quando_mfa_obrigatorio()` existe no banco, conferido na E180 em 2026-12-27). Sair da própria organização e criar a própria organização continuam sem a exigência, de
  propósito. No aplicativo o efeito já era coberto: `src/contexts/AuthContext.tsx:24` bloqueia a sessão em
  aal1 de quem tem fator verificado até o código ser digitado.
- **Trilha de auditoria**: registro automático de criação, alteração e exclusão nas tabelas de negócio e
  de permissão cobertas por gatilho (`campaigns`, `companies`, `deals`, `email_accounts`,
  `organization_members`, `scrape_jobs`, `workflows`, `workflow_runs`, `user_roles`, `ip_allowlist`,
  `organizations`, `api_keys`, `role_permissions`, além das tabelas de teto de gasto e de pedido de
  exclusão criadas nas etapas 151 e 152). A topologia é verificada por
  `scripts/sql/check-audit-triggers.sql`. A versão anterior dizia "registro de todas as ações sensíveis":
  é a lista acima, não "todas".

## 6. Retenção de Dados
- **Logs de Auditoria**: retidos por **5 anos** (1.827 dias), prazo necessário para uso legal do registro
  de quem fez o quê. O expurgo é diário, pelo agendamento `daily-log-retention` chamando
  `prune_audit_logs(1827)` — `supabase/migrations/20261125150000_auditoria_retencao_5_anos.sql:57-59`.
  O estado efetivo do `cron.job` em produção foi conferido em `pttzwlbidamibjssqiqb` em 2026-12-04
  (ver tabela de vereditos abaixo).
- **Dados de CRM**: mantidos enquanto a conta estiver ativa.
- **Dados Pós-Exclusão**: backup mantido por até 90 dias para fins de recuperação de desastre, sem acesso
  operacional. **NÃO VERIFICADO neste repositório**: é política de backup do provedor.

## 7. Controle de Custo em Integrações Pagas
Cada organização pode ter um **teto mensal de crédito** nas integrações pagas (etapa 151). Sem teto
definido, nada limita o gasto; com teto, a chamada paga que o ultrapassaria é recusada, e a verificação
que falha também recusa — `supabase/migrations/20261202080000_teto_gasto_credito_por_organizacao.sql`,
`supabase/functions/_shared/org-credit-budget.ts`. O teto é definido pelo administrador em
Lusha › Consumo de créditos.

## 8. Conferência deste documento contra o sistema (etapa 155)

| Afirmação | Veredito | Evidência / o que falta |
| --- | --- | --- |
| Operador: Lovable Cloud / Supabase | **falsa — documento corrigido** | Lovable é legado morto (pacote de maio/2026, projeto Supabase extinto); produção é Vercel + `pttzwlbidamibjssqiqb` (`docs/agentes/lovable-deploy.md`) |
| DPO identificado | **verdadeira** | **Abner**, `ti@promobrindes.com.br`, publicado em `/privacidade` (`src/pages/PrivacyPolicy.tsx`, rota em `src/App.tsx`) — identidade e contato exigidos pelo art. 41, §1 |
| Dados de usuário: nome, e-mail, senha, IP, logs | **verdadeira** | `profiles`, Supabase Auth, `auth_rate_limits.ip_address`, `audit_logs` |
| Dados de prospecção B2B | **verdadeira** | `companies`, `stakeholders`, `lusha_contacts` |
| Bases legais (contrato, legítimo interesse, consentimento) | **não verificável em código** | decisão jurídica do controlador |
| Direito de acesso pelo painel | **parcialmente verdadeira — texto ajustado** | perfil é do titular; exportação e trilha de auditoria passam pelo administrador (`DsarPanel.tsx`, RLS de `audit_logs`) |
| Direito de correção | **verdadeira** | `SettingsView.tsx` (perfil) + pedido de retificação no painel LGPD |
| "Excluir Conta" com hard-delete | **falsa — sistema corrigido e texto corrigido** | não existia nada (`"Excluir Conta"`, `delete-account`, `deleteAccount` = 0 ocorrências na auditoria); agora há pedido do titular com 30 dias, cancelável, atendido por pseudonimização (etapa 152) |
| Portabilidade por CSV/JSON | **verdadeira** | `CompaniesView.tsx:141,310`; `export_subject_data` |
| Criptografia em repouso e em trânsito | **NÃO VERIFICADO** | configuração do provedor; não há evidência no repositório |
| "RLS garante que uma organização nunca acesse dados de outra" | **verdadeira no que dá para medir; sem prova exaustiva** | G14-1 e G14-2 corrigidos (`20261126000000`, `20261126020000`); G14-3 fechado: **0** políticas de `public` usam `policyname` em `qual`/`with_check` (consulta em `pttzwlbidamibjssqiqb`, 2026-12-04). Não há teste que prove tabela por tabela |
| MFA obrigatória para administradores | **verdadeira desde 2026-12-04; no servidor desde a A-009** | etapa 153 implementou o mecanismo (antes: `AuthContext` só exigia código de quem já tinha fator); a flag `require_admin_mfa` foi ligada em produção em 2026-12-04 e a RPC responde `enrollment_required: true` para o admin sem fator verificado |
| "Audit logs de todas as ações sensíveis" | **exagerada — texto corrigido para a lista real** | gatilhos por tabela; topologia verificada em `scripts/sql/check-audit-triggers.sql` |
| Retenção de auditoria por 5 anos | **verdadeira no código e em produção** | `20261125150000_auditoria_retencao_5_anos.sql:57-59`; `cron.job` `daily-log-retention`, schedule `15 3 * * *`, `active = true` — lido em `pttzwlbidamibjssqiqb` em 2026-12-04 |
| Backup pós-exclusão por 90 dias | **falsa na configuração atual — medido em 2026-12-27** | A API de gestão devolve **8 backups físicos diários (`COMPLETED`), de 2026-12-20 a 2026-12-27, `walg_enabled: true`, `pitr_enabled: false`**. Isto é: a retenção real é de **7 dias** e não há ponto-no-tempo (PITR). Um dado excluído continua existindo em backup por até 7 dias, não 90. A promessa de 90 dias só passa a ser verdadeira se o dono contratar retenção estendida ou PITR (decisão de custo, ver D42) |

Resolvido em 2026-12-04: o encarregado **Abner** (`ti@promobrindes.com.br`) foi publicado na página
`/privacidade` e o link morto do aviso de aceite no login passou a apontar para ela — art. 41, §1 fechado.
Também resolvido em 2026-12-04: a obrigatoriedade de
segundo fator para administradores foi ligada em produção (etapa 153, `set_require_admin_mfa_flag(true)`).
Resolvidas em 2026-12-04: o canal de suporte existe publicado na aplicação; o `cron.job`
`daily-log-retention` está ativo e as políticas com guarda por nome são **zero** — medido no banco.

---
*Última atualização: 7 de Dezembro de 2026 — ROPA, DPA e DPIA publicados (`docs/LGPD-ROPA.md`, `docs/LGPD-DPA.md`, `docs/LGPD-DPIA.md`) e este relatório ligado a eles.*
