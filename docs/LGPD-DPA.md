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
| **Supabase**                       | Armazenamento e autenticação             | todo o banco e as credenciais OAuth do cliente                                                            | projeto `pttzwlbidamibjssqiqb`; `organizations`, `email_accounts.access_token`                                              | `sm-us-west-2` — **NÃO VERIFICADO** pelo código (é configuração do painel) | contrato do plano Supabase — **NÃO VERIFICADO**                                                                                               |
| **Vercel**                         | Hospedagem do front e das edge functions | requisição HTTP (IP, agente), conteúdo das respostas                                                      | `https://promo-lux-v2.vercel.app` (`docs/agentes/lovable-deploy.md`)                                                        | região automática — **NÃO VERIFICADO**                                     | contrato do plano Vercel — **NÃO VERIFICADO**                                                                                                 |
| **Lusha**                          | Enriquecimento de contato B2B            | `requestId` + lista de `contactIds` já existentes na Lusha                                                | `supabase/functions/lusha-reveal/index.ts:282-292`                                                                          | `https://api.lusha.com`                                                    | **NÃO VERIFICADO**                                                                                                                            |
| **LeadContact**                    | Enriquecimento de contato B2B            | corpo do pedido com o identificador do contato e o cookie de sessão da conta                              | `supabase/functions/_shared/leadcontact-client.ts:85-96` (`api.leadcontact.ai`)                                             | `api.leadcontact.ai`                                                       | **NÃO VERIFICADO**                                                                                                                            |
| **HikerAPI / Bright Data / Apify** | Motores de raspagem de Instagram         | login de Instagram e `@` do perfil a consultar                                                            | `supabase/functions/_shared/hiker-client.ts`, `instagram-connection-status/index.ts:61,89`                                  | `hikerapi.com`, `api.brightdata.com`, `api.apify.com`                      | **NÃO VERIFICADO**. Atenção: `instagram-connection-status` só **testa credencial** (GET `/users/me`, `/dca/datasets`), não envia dado pessoal |
| **CNPJá**                          | Qualificação de CNPJ                     | CNPJ (dado de pessoa jurídica)                                                                            | `supabase/functions/cnpj-enrich/index.ts`, `cnpj-enrich-worker/index.ts`                                                    | `https://open.cnpja.com`                                                   | **NÃO VERIFICADO**                                                                                                                            |
| **Google Places**                  | Raspagem Google Maps                     | texto da busca (setor + cidade) e chave de API                                                            | `supabase/functions/_shared/places-fallback.ts:80-90,131-138`                                                               | `places.googleapis.com`                                                    | **NÃO VERIFICADO**                                                                                                                            |
| **Google — Gmail API**             | Envio e leitura da caixa do cliente      | **conteúdo integral da caixa de e-mail do cliente**: enviar e ler mensagens                               | `supabase/functions/email-oauth-connect/index.ts:5-10` — escopos `gmail.send`, `gmail.readonly`, `userinfo.email`, `openid` | `gmail.googleapis.com`                                                     | **NÃO VERIFICADO**; escopo `readonly` é amplo e precisa de justificativa no contrato                                                          |
| **Microsoft — Graph**              | Envio e leitura da caixa do cliente      | idem, para Outlook                                                                                        | `supabase/functions/email-oauth-connect/index.ts:11-17` — `Mail.Send`, `Mail.Read`, `openid`, `email`, `offline_access`     | `graph.microsoft.com`                                                      | **NÃO VERIFICADO**                                                                                                                            |
| **HubSpot**                        | Espelho de empresa no CRM do cliente     | nome, domínio, telefone, cidade, setor, descrição, nº de funcionários, receita, site, LinkedIn da empresa | `supabase/functions/hubspot-sync/index.ts:38-51` (`buildCompanyProps`)                                                      | `api.hubapi.com`                                                           | **NÃO VERIFICADO**                                                                                                                            |

Operadores que **não** apareceram no código e por isso não constam: a Lovable deixou de ser operadora
(ambiente legado, projeto Supabase extinto — `docs/agentes/lovable-deploy.md`).

## 2. Cláusulas que o instrumento assinado precisa ter (art. 39)

Para cada linha da tabela acima, o contrato deve prever, no mínimo:

1. **Finalidade e limite:** tratar o dado só para a finalidade desta ficha; não usar para treinar modelo nem
   para venda de audiência.
2. **Instrução do controlador:** o operador só age por instrução documentada do controlador; o sistema não
   contém envio fora da finalidade declarada — este é o ponto que a tabela acima comprova.
3. **Subcontratação:** avisar antes de contratar novo suboperador (o Supabase e a Vercel têm suboperadores
   próprios; Lusha e Google também).
4. **Segurança:** criptografia em trânsito (os dez destinos usam HTTPS; o código não permite `http://`) e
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

## 4. Pendências

| Pendência                                              | Por que                                                                                                                                                                                            |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Instrumento assinado de cada operador                  | fora do repositório; é assinatura do controlador                                                                                                                                                   |
| Região de armazenamento do Supabase e da Vercel        | configuração de painel, **NÃO VERIFICADO**                                                                                                                                                         |
| Justificativa do escopo `gmail.readonly` / `Mail.Read` | o sistema lê a caixa inteira para achar respostas (`email-poll-replies`); precisa de cláusula explícita no contrato do Google/Microsoft — escopo mínimo seria `gmail.metadata` ou busca por thread |
