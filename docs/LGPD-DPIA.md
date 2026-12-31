# DPIA — Avaliação de Impacto à Proteção de Dados (LGPD art. 38 / ANPD)

**Controlador:** LUX IA / a organização contratante. **Encarregado:** Abner — `ti@promobrindes.com.br`.
**Escopo:** tratamentos de risco elevado identificados no ROPA (`docs/LGPD-ROPA.md`): raspagem em escala
(operações 5, 6, 7), campanha de e-mail com rastreio (operação 8) e enriquecimento de perfil profissional
(operação 5). Dado sensível não entrou no escopo porque o inventário não encontrou coluna de saúde, biometria
ou opinião política.

## 1. Por que este tratamento exige DPIA

- **Raspagem e enriquecimento** tratam dado de pessoa que nunca interagiu com o sistema (titular ausente),
  em volume não limitado por lei, baseado em legítimo interesse — o art. 38 e a ANPD tratam esse conjunto como
  risco elevado.
- **Rastreio de abertura e clique** produz perfil comportamental de comunicação.
- **Multi-tenant:** um erro de isolamento expõe dado de uma empresa a outra, multiplicando o impacto.

## 2. Riscos avaliados, com o que a auditoria mediu

Escala: probabilidade e impacto de 1 (baixo) a 5 (alto); risco = probabilidade × impacto.

| #   | Risco                                                                | Prob. | Impacto | Risco  | Controle hoje (evidência)                                                                                                                                                                                                                                                 | Situação                                                                                                         |
| --- | -------------------------------------------------------------------- | ----- | ------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| R1  | Acesso indevido entre organizações                                   | 2     | 5       | **10** | RLS por organização; duas falhas reais corrigidas (`20261126000000_audit_logs_escopo_organizacao.sql`, `20261126020000_caches_apollo_cnpj_sem_leitura_authenticated.sql`); **0** políticas com guarda por nome em produção (medido em `pttzwlbidamibjssqiqb`, 2026-12-04) | mitigado; sem teste que prove tabela por tabela                                                                  |
| R2  | Função do banco aberta ao visitante sem login                        | 3     | 5       | **15** | Auditoria de grants fechou funções que escreviam em tabela aberta e liberou as 62 que o serviço interno precisava; baseline em `scripts/sql/service-role-missing-baseline.txt`; conferido por script em CI                                                                | **risco que já esteve aberto** — fechado no código; estado em produção **CONFERIDO em 2026-12-27** (E180): 521 migrations aplicadas, `auth_is_service()` e as funções privilegiadas fechadas para `anon` |
| R3  | Enriquecimento de pessoa que pediu para não ser contatada            | 2     | 4       | **8**  | `email_suppressions` (permanente, por finalidade de não incomodar); o apagamento agora cobre campanha, Instagram e raspagem (`20261206230000_dsar_campanha_e_scraping.sql`)                                                                                               | mitigado                                                                                                         |
| R4  | Pedido de exclusão não alcançar tudo (titular apagado "pela metade") | 3     | 4       | **12** | `erase_subject_data` cobre campanha, Instagram e scraping web além do CRM, provado em 22/22 cenários em Postgres descartável; auditoria do apagamento gravada                                                                                                             | fechado no código                                                                                                |
| R5  | Vazamento pela caixa de e-mail conectada (escopo amplo do OAuth)     | 2     | 5       | **10** | Escopos declarados em `email-oauth-connect/index.ts:5-17`; token em `email_accounts`; sistema sem endpoint que devolva a caixa ao navegador                                                                                                                               | **aberto** — `gmail.readonly`/`Mail.Read` leem a caixa inteira; contrato do Google/Microsoft precisa de cláusula |
| R6  | Acesso de fora da rede liberada (IP)                                 | 2     | 3       | **6**  | `ip_allowlist` por organização + `is_ip_allowed`; bloqueio aplicado na borda e aviso ao usuário                                                                                                                                                                           | mitigado; limite conhecido: um único IP por organização, o último a entrar sobrescreve                           |
| R7  | Conta de administrador comprometida                                  | 2     | 5       | **10** | MFA obrigatório para administrador ligado em produção em 2026-12-04 (`feature_flags.require_admin_mfa = true`); tela `MfaEnrollmentGate.tsx`; desde a A-009 as escritas privilegiadas (`api_keys`, `ip_allowlist`, convites, membros, organizações) exigem sessão aal2 nas próprias policies                                                                                                                              | mitigado                                                                                                         |
| R8  | Transferência internacional sem base declarada                       | 3     | 3       | **9**  | ROPA §3 e DPA §2.8 exigem base do art. 33                                                                                                                                                                                                                                 | **aberto** — é cláusula contratual, não código                                                                   |
| R9  | Uso do dado para finalidade não declarada pelo operador              | 1     | 5       | **5**  | O sistema só envia o que o DPA tabula (`docs/LGPD-DPA.md` §1, com `arquivo:linha`)                                                                                                                                                                                        | mitigado no que o código controla                                                                                |
| R10 | Credencial de terceiro em texto no banco                             | 2     | 4       | **8**  | `email_accounts.access_token` guarda o token OAuth do cliente; demais chaves ficam em secret do Supabase, não em tabela                                                                                                                                                   | **aberto** — decisão de negócio: cifrar a coluna ou restringir a leitura por função                              |; `message_channels.secret_ciphertext` guarda o segredo do canal de SMS/WhatsApp **cifrado** (nunca em texto), conferido na E180 em 2026-12-27 |

## 3. Medidas de mitigação obrigatórias antes de uso em escala

1. **R2:** aplicar em produção as migrations de grants já versionadas e rodar o script de baseline contra
   produção, não só o ambiente de teste (a CI hoje mede um cenário irreal — ambiente de teste com 71 funções
   abertas contra 0 em produção).
2. **R5:** reduzir o escopo de leitura do Gmail/Outlook ao mínimo (busca por thread ou cabeçalho) ou registrar
   no contrato do Google/Microsoft a justificativa da leitura integral.
3. **R8:** fechar a base de transferência internacional com a assessoria jurídica; declarar no painel de cada
   operador.
4. **R10:** cifrar `email_accounts.access_token`/`refresh_token` ou tirá-los da leitura por `authenticated`.
5. **R1:** criar teste automatizado que prove o isolamento tabela por tabela (a regra existe; falta a prova).

## 4. Direito dos titulares neste tratamento

O titular tem, sem depender de login: e-mail para o encarregado (`ti@promobrindes.com.br`), publicado em
`/privacidade`; e, quando é usuário da plataforma, o pedido de exclusão com 30 dias cancelável
(`AccountDeletionPanel.tsx`) atendido por pseudonimização irreversível. Para o titular **de prospecção**
(que não é usuário), o canal é o encarregado — não existe hoje autoatendimento público para esse titular, e
essa é a lacuna declarada deste DPIA.

## 5. Revisão

Revisar quando mudar: destino de integração novo, novo operador, mudança de escopo OAuth, incidente de
segurança, ou no máximo a cada 12 meses. Última medição do inventário: **2026-12-07**.

## 6. Pendências declaradas

| Pendência                                                       | Por que                                         |
| --------------------------------------------------------------- | ----------------------------------------------- |
| Autoatendimento do titular não-usuário                          | hoje só por e-mail ao encarregado               |
| Teste de isolamento tabela por tabela                           | regra existe, prova automatizada não            |
| Estado real dos grants em produção                              | **CONFERIDO em 2026-12-27** (E180): 521 migrations aplicadas em produção |
| Justificativa contratual do escopo `gmail.readonly`/`Mail.Read` | decisão contratual                              |

**Última atualização:** 2026-12-27 (E180 — R2, R6, R10 e a pendência de grants refeitos com evidência de produção: 521 migrations aplicadas).
