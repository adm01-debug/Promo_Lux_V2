# DPA — Acordo de Tratamento de Dados com Operadores (LGPD art. 39)

**Controlador:** LUX IA / a organização contratante.
**Encarregado:** Abner — `ti@promobrindes.com.br`.

Este documento é a **ficha de contratação** de cada operador: o que ele recebe, para quê, onde guarda, por quanto
tempo e que cláusula precisa constar no instrumento assinado. O instrumento em si (contrato com o fornecedor)
**não está no repositório**: é assinatura do controlador. O que o repositório prova é **o que o sistema envia** —
e é isso que está tabelado abaixo, com `arquivo:linha`.

## 1. Operadores e o dado que o sistema realmente envia

| Operador                           | Papel                                    | Dado enviado (medido no código)                                                                           | Evidência                                                                                                                   | Local do envio                                                             | Situação do contrato                                                                                                                          |
| ---------------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| **Supabase**                       | Armazenamento e autenticação             | todo o banco e as credenciais OAuth do cliente                                                            | projeto `pttzwlbidamibjssqiqb`; `organizations`, `email_accounts.access_token`                                              | **`us-east-2`** (Ohio, EUA) — lido da API de gestão do Supabase em **2026-12-27** (`GET /v1/projects/pttzwlbidamibjssqiqb` → `"region": "us-east-2"`; o documento dizia `sm-us-west-2`, que estava errado) | **Plano `pro`** da organização `Promo Brindes | 2027`, lido na mesma data. Termo de tratamento: os DPA padrão do Supabase são aceitos **na criação da conta** e não ficam acessíveis para leitura (`/v1/organizations/{id}` não os expõe); a data de aceite **não é recuperável por código** — depende do dono confirmar no painel (D42) |                                                                                               |
| **Vercel**                         | Hospedagem do front e das edge functions | requisição HTTP (IP, agente), conteúdo das respostas                                                      | `https://promo-lux-v2.vercel.app` (`docs/agentes/lovable-deploy.md`)                                                        | **`iad1`** (Washington, EUA) — lido da API da Vercel em **2026-12-27** (`GET /v13/deployments/{id}` → `"regions": ["iad1"]`, deployment `dpl_4h3AGkEJL1iQ7ywBc7TFwoAeC9mC`) | **Plano `pro`** do time `promo-brindes-2027`, lido em `/v2/teams`. Termo: mesma limitação do Supabase — aceito no cadastro e a API não expõe a data (D42) |                                                                                                 |
| **Lusha**                          | Enriquecimento de contato B2B            | `requestId` + lista de `contactIds` já existentes na Lusha                                                | `supabase/functions/lusha-reveal/index.ts:282-292`                                                                          | `https://api.lusha.com`                                                    | **NÃO VERIFICADO**                                                                                                                            |
| **LeadContact**                    | Enriquecimento de contato B2B            | corpo do pedido com o identificador do contato e o cookie de sessão da conta                              | `supabase/functions/_shared/leadcontact-client.ts:85-96` (`api.leadcontact.ai`)                                             | `api.leadcontact.ai`                                                       | **NÃO VERIFICADO**                                                                                                                            |
| **HikerAPI / Bright Data / Apify** | Motores de raspagem de Instagram         | login de Instagram e `@` do perfil a consultar                                                            | `supabase/functions/_shared/hiker-client.ts`, `instagram-connection-status/index.ts:61,89`                                  | `hikerapi.com`, `api.brightdata.com`, `api.apify.com`                      | **NÃO VERIFICADO**. Atenção: `instagram-connection-status` só **testa credencial** (GET `/users/me`, `/dca/datasets`), não envia dado pessoal |
| **CNPJá**                          | Qualificação de CNPJ                     | CNPJ (dado de pessoa jurídica)                                                                            | `supabase/functions/cnpj-enrich/index.ts`, `cnpj-enrich-worker/index.ts`                                                    | `https://open.cnpja.com`                                                   | **NÃO VERIFICADO**                                                                                                                            |
| **Google Places**                  | Raspagem Google Maps                     | texto da busca (setor + cidade) e chave de API                                                            | `supabase/functions/_shared/places-fallback.ts:80-90,131-138`                                                               | `places.googleapis.com`                                                    | **NÃO VERIFICADO**                                                                                                                            |
| **Google — Gmail API**             | Envio e leitura da caixa do cliente      | **conteúdo integral da caixa de e-mail do cliente**: enviar e ler mensagens                               | `supabase/functions/email-oauth-connect/index.ts:5-10` — escopos `gmail.send`, `gmail.readonly`, `userinfo.email`, `openid` | `gmail.googleapis.com`                                                     | **NÃO VERIFICADO**; escopo `readonly` é amplo e precisa de justificativa no contrato                                                          |
| **Microsoft — Graph**              | Envio e leitura da caixa do cliente      | idem, para Outlook                                                                                        | `supabase/functions/email-oauth-connect/index.ts:11-17` — `Mail.Send`, `Mail.Read`, `openid`, `email`, `offline_access`     | `graph.microsoft.com`                                                      | **NÃO VERIFICADO**                                                                                                                            |
| **HubSpot**                        | Espelho de empresa no CRM do cliente     | nome, domínio, telefone, cidade, setor, descrição, nº de funcionários, receita, site, LinkedIn da empresa | `supabase/functions/hubspot-sync/index.ts:38-51` (`buildCompanyProps`)                                                      | `api.hubapi.com`                                                           | **NÃO VERIFICADO**                                                                                                                            |
<<<<<<< HEAD
| **Pipedrive** | Espelho de empresa no CRM do cliente | dados de empresa e de contato do CRM, no mesmo formato do HubSpot | `supabase/functions/pipedrive-sync/pipedrive.ts` | `api.pipedrive.com` | **NAO VERIFICADO** |
| **Salesforce** | Espelho de empresa no CRM do cliente | dados de empresa e de contato do CRM | `supabase/functions/salesforce-sync/salesforce.ts:36-90` (usa `instance_url` da Connected App do cliente) | `https://<instance_url>` do cliente | **NAO VERIFICADO** |
| **Twilio** | Envio de SMS de campanha | numero de telefone do destinatario e texto da mensagem | `supabase/functions/message-send/index.ts:120` | `api.twilio.com` | **NAO VERIFICADO** |
| **WhatsApp Cloud API (Meta)** | Envio de mensagem de WhatsApp | numero de telefone do destinatario e texto da mensagem | `supabase/functions/message-send/index.ts:86` | `graph.facebook.com` | **NAO VERIFICADO** |
| **Cloudflare** | Protecao de borda e repasse do IP real | endereco IP do visitante no cabecalho `cf-connecting-ip` | `supabase/functions/_shared/request-ip.ts:18-19` | cabecalho de borda | **NAO VERIFICADO**. Nao ha chamada de API: o dado chega por cabecalho |
| **OpenStreetMap (Nominatim)** | Conversao de endereco em coordenada | endereco textual digitado (rua, cidade) | `supabase/functions/gmaps-proxy/index.ts:186-192` | `nominatim.openstreetmap.org` | **NAO VERIFICADO**. Politica do servico exige 1 req/s (ja respeitada no codigo) |
||||||| parent of 347c754d4 (chore(lgpd): registro de operacoes, fichas de operador e politica publicada (E180/E181))
=======
| **Salesforce**                     | Espelho de conta no CRM do cliente       | nome, telefone, setor e cidade da conta — `supabase/functions/salesforce-sync/index.ts:141-142` (`instance_url` + Connected App configurados pelo admin) |
| **Pipedrive**                      | Espelho de empresa no CRM do cliente     | nome, domínio e telefone da empresa — `supabase/functions/pipedrive-sync/pipedrive.ts:16` |
| **OpenStreetMap**                  | Desenho de mapa e contorno de região     | texto da busca e o retângulo de coordenadas — `supabase/functions/gmaps-proxy/index.ts:186,220` (Nominatim); os ladrilhos do mapa saem para `*.tile.openstreetmap.org` |
| **Twilio**                         | Envio de SMS do cliente                  | número de destino (`to`), corpo da mensagem e o `account_ref` do canal — `supabase/functions/message-send/index.ts:120` |
| **Meta (WhatsApp Cloud API)**      | Envio de WhatsApp do cliente             | número de destino, corpo da mensagem e o `account_ref` do canal — `supabase/functions/message-send/index.ts:86,94` |
>>>>>>> 347c754d4 (chore(lgpd): registro de operacoes, fichas de operador e politica publicada (E180/E181))
| **Gateway de IA (Lovable) → Gemini** | Análise por IA: pontuação de lead, análise de conversa, redação de e-mail e extração de página | texto do prompt: nome, cargo, senioridade, departamento e empresa do contato; conteúdo (e áudio) da conversa de atendimento; rascunho de e-mail; trecho da página raspada | `supabase/functions/_shared/llm-config.ts:17`; chamadas em `lead-score-ai/index.ts:144`, `conversation-intel/index.ts:119`, `email-writer-bulk`, `ai-agent`, `web-scrape-extract`; contexto montado em `_shared/lead-score-context.ts:56-67` | `ai.gateway.lovable.dev` → modelo `google/gemini-2.5-flash` | **NÃO VERIFICADO**. A cláusula de não treinar modelo com o dado enviado é a mais importante desta linha |

A Lovable **não é mais operadora de hospedagem** (ambiente legado, projeto Supabase extinto —
`docs/agentes/lovable-deploy.md`), mas **continua operadora como gateway de IA**: é o endpoint padrão de
`_shared/llm-config.ts:17` e todas as chamadas de IA passam por ele enquanto `AI_ENDPOINT` não for trocada
por ambiente. A linha do gateway acima foi acrescentada em 2026-12-17 (A-153), quando se mediu que a ficha
tinha 10 destinos e o sistema enviava para 11.

**Dezesseis destinos (E180, 2026-12-27).** Twilio e Meta entraram quando se mediu a operação 13 do ROPA:
o `message-send` envia SMS por `api.twilio.com` e WhatsApp por `graph.facebook.com`. Somados aos 11 medidos em
2026-12-17, a ficha passa a descrever **13** destinos. Salesforce, Pipedrive e OpenStreetMap, medidos no mesmo dia nas edges `salesforce-sync`, `pipedrive-sync` e `gmaps-proxy`, fecham em **16**. `Calendars.ReadWrite` e `calendar.events` **ficam**:
o `calendar-sync` realmente cria e altera evento de tarefa (`supabase/functions/calendar-sync/index.ts:47,241`),
sem acesso a agenda de terceiro.

## 2. Cláusulas que o instrumento assinado precisa ter (art. 39)

Para cada linha da tabela acima, o contrato deve prever, no mínimo:

1. **Finalidade e limite:** tratar o dado só para a finalidade desta ficha; não usar para treinar modelo nem
   para venda de audiência.
2. **Instrução do controlador:** o operador só age por instrução documentada do controlador; o sistema não
   contém envio fora da finalidade declarada — este é o ponto que a tabela acima comprova.
3. **Subcontratação:** avisar antes de contratar novo suboperador (o Supabase e a Vercel têm suboperadores
   próprios; Lusha e Google também).
<<<<<<< HEAD
4. **Segurança:** criptografia em trânsito (todos os destinos usam HTTPS; o código não permite `http://`) e
||||||| parent of 347c754d4 (chore(lgpd): registro de operacoes, fichas de operador e politica publicada (E180/E181))
4. **Segurança:** criptografia em trânsito (os dez destinos usam HTTPS; o código não permite `http://`) e
=======
4. **Segurança:** criptografia em trânsito (os dezesseis destinos usam HTTPS; o código não permite `http://`) e
>>>>>>> 347c754d4 (chore(lgpd): registro de operacoes, fichas de operador e politica publicada (E180/E181))
   em repouso (garantia da plataforma, **NÃO VERIFICADO** no repositório).
5. **Violação de dados:** notificar o controlador sem demora injustificada — prazo a fixar no contrato.
6. **Eliminação ao término:** devolver ou eliminar, à escolha do controlador. No sistema, a eliminação é por
   **pseudonimização irreversível** (`erase_subject_data`, `20261122250000_dsar_lgpd.sql` e
   `20261206230000_dsar_campanha_e_scraping.sql`), preservando a prova de auditoria que o art. 16 exige.
7. **Auditoria:** direito de o controlador auditar o operador.
8. **Transferência internacional:** base do art. 33 declarada.

## 3. Regra de operação que a plataforma já entrega ao cliente

- **Escopo da credencial:** o OAuth do cliente é conectado com escolha explícita entre **usuário** e
  **organização** (`email-oauth-connect/index.ts:36,52,63`), e o token fica guardado em `email_accounts`
  (`access_token`, `refresh_token`). Revogar é desconectar a conta na tela de e-mail.
- **Segredo de integração não fica em tabela:** as chaves de Lusha, HikerAPI, CNPJá, Bright Data, Apify e
  Google Places vivem em secret do Supabase (`Deno.env`), não em coluna de negócio.
- **Teto de gasto** por organização nas integrações pagas: `20261202080000_teto_gasto_credito_por_organizacao.sql`.

## 3.1 Prazo do backup e o que o código consegue provar

| Pergunta | Resposta em 2026-12-27 | Como foi medido |
| --- | --- | --- |
| Quantos backups existem hoje | **8 snapshots físicos, todos `COMPLETED`** | `GET /v1/projects/pttzwlbidamibjssqiqb/database/backups` |
| Janela coberta | **2026-12-20 a 2026-12-27** (7 dias) | os 8 `inserted_at` da mesma resposta |
| Arquivo contínuo do WAL | **ligado** (`walg_enabled: true`) | mesma resposta |
| Restauração a qualquer minuto | **desligada** (`pitr_enabled: false`) | mesma resposta |
| Região | **`us-east-2`** (Ohio, EUA) | `GET /v1/projects/pttzwlbidamibjssqiqb` |
| Plano | **`pro`** | `GET /v1/organizations/xrrhvlfxuodojrxnebjr` |
| Data de aceite do termo do Supabase | **não recuperável por código** — o DPA do Supabase é aceito na criação da conta e a API não o expõe | tentativa em `/v1/organizations/{id}`; a rota devolve só nome, plano e canais |

**O que isso significa para o titular:** a promessa "backup pós-exclusão por 90 dias" **não é
verdadeira hoje**. O que existe é 7 dias de snapshot diário. Depois disso o dado sai do backup
sozinho, e antes disso ele não pode ser apagado a pedido — o que é aceitável pela LGPD (art. 16, I,
guarda obrigatória para exercício de direito) **desde que o aviso de privacidade diga 7 dias e não
90**. Alinhar o texto público com o número real é decisão do dono (D42).

## 3.2 Termo de dados por operador

"Não versionar contrato nem aceitar termo em nome do dono" é a regra da E182, e ela foi respeitada:
a coluna abaixo registra **o que se sabe**, com data da leitura, e o que falta fica com o motivo.

| Operador | Há termo? | Data conhecida | Responsável |
| --- | --- | --- | --- |
| Supabase | DPA padrão aceito na criação da conta; **data não recuperável por API** | conta criada em **2026-07-21** (`created_at` do projeto, lido em 2026-12-27) — o aceite é anterior ou igual a esta data | dono, no painel |
| Vercel (plano `pro`, time `promo-brindes-2027`) | DPA padrão do plano; **data não recuperável por API** | time `promo-brindes-2027` verificado em 2026-12-27; data do aceite **não recuperável** | dono, no painel |
| Google (Gmail API) | Termo do Cloud/Workspace; **data não verificada** | — | dono |
| Microsoft (Graph) | Termo do Entra/Azure; **data não verificada** | — | dono |
| Lusha, LeadContact, HikerAPI, Bright Data, Apify, CNPJá, Google Places, HubSpot, Salesforce, Pipedrive, Twilio, WhatsApp, OpenStreetMap/Nominatim | **não verificados** | — | dono ou jurídico |
| Gateway de IA (Lovable → Gemini) | **não verificado**; a cláusula que importa é a de não treinar modelo com o dado enviado | — | dono |

O levantamento acima fecha o que é **possível** fechar por código. O que sobra é leitura de painel
ou contrato assinado — é a lista D42 do dono.

## 4. Pendências

| Pendência                                              | Por que                                                                                                                                                                                            |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Instrumento assinado de cada operador                  | fora do repositório; é assinatura do controlador                                                                                                                                                   |
| Região da **Vercel**                                   | **resolvida**: `iad1` (Washington, EUA), lida de `/v13/deployments/{id}` em 2026-12-27; plano `pro` do time `promo-brindes-2027`                                                                                                                                    |
| Retenção de backup de **90 dias** (A-160)              | **hoje são 7 dias** e sem PITR — medido em 2026-12-27 (`pitr_enabled: false`, 8 snapshots diários de 20 a 27/12). Fechar a promessa exige contratar retenção estendida: **decisão de custo do dono** |
| Justificativa do escopo `gmail.readonly` / `Mail.Read` | o sistema lê a caixa inteira para achar respostas (`email-poll-replies`); precisa de cláusula explícita no contrato do Google/Microsoft — escopo mínimo seria `gmail.metadata` ou busca por thread |
