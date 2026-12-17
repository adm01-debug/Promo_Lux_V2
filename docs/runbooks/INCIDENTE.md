# Runbook — Incidentes em Produção

**Última atualização:** 2026-12-12
**Escopo:** LUX IA em produção — app Vercel (`promobrindes.com.br`), Supabase
`pttzwlbidamibjssqiqb` (Postgres + Auth + Storage + Edge Functions) e os 51 cron
jobs `pg_cron` que sustentam filas, alertas e retenção.
**Complementa:** [disaster-recovery.md](./disaster-recovery.md) (perda de dados /
restore), [drift-reconciliacao-2026-11-13.md](./drift-reconciliacao-2026-11-13.md)
(banco divergindo do repositório) e [migrations.md](./migrations.md) (schema).

---

## 1. Severidade — como classificar em 60 segundos

| Nível | Critério | Exemplos no LUX IA | Primeira resposta |
|---|---|---|---|
| **SEV1** | Cliente não consegue trabalhar ou dado de cliente exposto/perdido | Login fora, `/status` em `outage`, 5xx generalizado, `audit_logs` mostrando acesso cross-org, DLQ crescendo sem parar, dado apagado | Minutos. Comunicação imediata. |
| **SEV2** | Função importante degradada, existe contorno | Campanhas param de disparar, Lusha/Oráculo falhando, `evaluate-api-latency-15min` alertando por p95, webhook não entregando, e-mail não sincroniza | 1 hora. |
| **SEV3** | Perda de observabilidade ou degradação sem impacto no cliente | Cron de snapshot falhando, retenção não rodando, alerta sem destinatário, relatório agendado atrasado | 1 dia útil. |
| **SEV4** | Cosmético / melhoria | Texto, layout, ordenação | Próxima sprint. |

Classificação errada custa caro nos dois sentidos: tratar SEV3 como SEV1 queima
o time e gera fadiga de alerta; tratar SEV1 como SEV2 deixa cliente sem
resposta. Na dúvida entre dois níveis, **assuma o mais alto** e reclassifique
quando tiver dado.

**Quem lidera:** o incidente tem **um** comandante (quem diagnosticou ou quem o
dono indicou). O comandante decide prioridade e comunicação; não é o que mais
codifica. Ninguém abre uma segunda frente de diagnóstico sem avisar o comandante.

---

## 2. Diagnóstico inicial (2 minutos)

### 2.1 Estado geral do sistema

```sql
-- Visão única: backlog das filas + idade dos snapshots
SELECT jsonb_pretty(public.system_recovery_health()::jsonb);
```

Retorna `queues` (`scrape_backlog`, `web_scrape_backlog`, `dlq_web_pending`,
`dlq_legacy_pending`) e `snapshots` (`pg_net_last`, `db_health_last`).
Backlog > 0 que não cai em 15 min, ou snapshot com mais de 30 min de idade, já
explica boa parte dos incidentes de fila e de observabilidade.

### 2.2 Crons — o que deveria estar rodando e o que está falhando

```sql
-- Jobs ativos
SELECT jobname, schedule, active FROM cron.job WHERE active ORDER BY jobname;

-- Falhas nas últimas 24h (o que quebrou de fato)
SELECT j.jobname, d.status, d.start_time, left(d.return_message, 200) AS msg
FROM cron.job_run_details d
JOIN cron.job j ON j.jobid = d.jobid
WHERE d.start_time > now() - interval '24 hours'
  AND d.status <> 'succeeded'
ORDER BY d.start_time DESC
LIMIT 50;
```

Baseline medido em 2026-12-12 00:59 UTC: **51 jobs ativos, nenhuma falha em
7 dias**. Qualquer falha que apareça aqui é anomalia nova.

### 2.3 Erros de aplicação

```sql
-- Erros que o front reportou
SELECT created_at, left(message, 160) AS msg, count(*) OVER () AS total
FROM public.client_error_reports
WHERE created_at > now() - interval '2 hours'
ORDER BY created_at DESC LIMIT 20;

-- Taxa de 5xx / latência por rota (alimenta os alertas)
SELECT * FROM public.api_latency_snapshots
WHERE captured_at > now() - interval '2 hours'
ORDER BY captured_at DESC LIMIT 20;
```

### 2.4 Segurança / multi-tenancy

```sql
-- Violações cross-org e acesso administrativo recente
SELECT created_at, table_name, action, organization_id, actor_id
FROM public.audit_logs
WHERE created_at > now() - interval '6 hours'
  AND action IN ('delete', 'execute')
ORDER BY created_at DESC LIMIT 30;
```

Violação cross-org detectada = **SEV1 imediato**, mesmo que nada visível tenha
quebrado. O cron `org-violation-alerts-5min` grava em `org_violation_alerts` e
notifica os admins da organização afetada.

### 2.5 Edge functions

Não há script no repositório que baixe log de edge function. Caminho oficial:

1. Supabase Dashboard → projeto `pttzwlbidamibjssqiqb` → **Edge Functions** →
   escolher a function → **Logs** (filtrar por `level:error` na última hora).
2. Para erro do lado do navegador que originou a chamada, ver
   `public.client_error_reports` (§2.3) — o `metadata` traz a rota e a function.

Sintoma típico de edge function caída: as tabelas de fila (`scrape_queue`,
`web_scrape_queue`, `campaign_messages`) crescem e a DLQ deixa de ser purgada,
mas o banco continua saudável — ou seja, `system_recovery_health()` acusa
backlog com crons `succeeded`.

---

## 3. Onde os alertas chegam hoje

Todos os alertas internos entram na tabela `public.notifications`
(`type = 'system'` ou `'signal'`, `user_id` + `organization_id`) e aparecem no
sino do app. Não há push para Slack/PagerDuty — quem está de plantão precisa
estar com o app aberto.

| Alerta | Origem | Frequência | Para quem |
|---|---|---|---|
| p95 / taxa de erro por rota | `evaluate-api-latency-15min` → `api_latency_alert_history` | 15 min | admins da org |
| Disjuntor aberto / meio-aberto | `circuit-breaker-alerts-every-5min` | 5 min | admins |
| DLQ com item pendente | `dlq-alerts-15min` | 15 min | admins |
| Backlog parado na fila (reaper) | `reaper-alerts-30min` | 30 min | admins |
| SLO da fila violado | `sla-alerts-hourly` | 1 h | admins |
| Violação cross-org | `org-violation-alerts-5min` | 5 min | admins da org afetada |
| Cron que não rodou no horário | `crons-parados-horario` → `verificar_crons_parados()` | 1 h | admins |
| Cookie/credencial de provider vencida | `vault-cookie-health-daily` | 1×/dia | admins |
| Tarefa de deal vencida | `notificar-tarefas-5min` | 5 min | responsável da tarefa |

> **Lacuna conhecida:** alerta que só vira `notifications` morre se ninguém abre o
> app. Canal externo (Slack/e-mail para plantão) ainda não existe — ver
> `docs/auditoria-planejado/` (SC16). Enquanto isso, o plantão é: **abrir
> `/monitoring` no início e no fim do dia**.

---

## 4. Playbooks por sintoma

### 4.1 Login fora ou sessão inválida em massa (SEV1)

1. Verificar se o problema é só seu: aba anônima + outra conta.
2. `SELECT count(*) FROM auth.users WHERE last_sign_in_at > now() - interval '15 minutes';`
   — se o número caiu a zero com usuários ativos, é Auth.
3. Supabase Dashboard → **Auth → Logs** (`auth_logs`) filtrando por `error`.
4. Causa mais comum: sessão expirada e refresh token inválido (deploy que trocou
   a chave, ou relógio do servidor). Rotacionar `SUPABASE_ANON_KEY` só com o dono.
5. Contorno: e-mails de reset de senha via `auth.admin.generateLink` (sem senha
   em log).

### 4.2 Campanhas não disparam (SEV2)

1. `SELECT delivery_status, count(*) FROM campaign_messages GROUP BY 1;` e
   `SELECT count(*) FROM campaign_messages WHERE sent_at IS NULL AND sending_started_at < now() - interval '1 hour';`
   — mensagem sem `sent_at` e com `send_error` preenchido é a falha real.
2. Cron `campaign-dispatch-10min` rodou? (seção 2.2)
3. `SELECT * FROM email_accounts;` — conta sem credencial válida trava o envio.
4. `SELECT * FROM email_suppressions ORDER BY created_at DESC LIMIT 20;` —
   bounce/complaint em massa derruba entregabilidade.
5. `reap-stuck-campaign-messages` (5 min) devolve mensagens presas a `pending`;
   se elas reaparecem, a edge `campaign-dispatch` está falhando — ver 2.5.

### 4.3 Raspagem / scraping parado (SEV2)

1. `system_recovery_health()` → `scrape_backlog` e `web_scrape_backlog`.
2. `SELECT status, count(*) FROM scrape_queue GROUP BY 1;` — estados possíveis:
   `queued`, `processing`, `succeeded`, `dead`. `processing` com `locked_at`
   antigo = worker travado.
3. Se houver backlog e o cron `process-scrape-queue` está `succeeded`, o
   problema é a edge `web-scrape-worker` ou o proxy da org (`org_proxies`).
4. DLQ: `SELECT * FROM scrape_dead_letter ORDER BY created_at DESC LIMIT 10;`
   Reenvio é manual e intencional (`purge-dead-letter-daily` só apaga stale).

### 4.4 Lusha / Oráculo falhando ou gastando sem controle (SEV2)

1. `SELECT * FROM circuit_breakers WHERE state <> 'closed';` — disjuntor aberto
   significa upstream recusando.
2. Consumo: `SELECT operation, sum(credits_charged) FROM lusha_credit_usage_log
   WHERE created_at >= date_trunc('month', now()) GROUP BY 1;`
3. Teto por org: `SELECT * FROM org_credit_budgets;` e
   `public._org_credit_used(<org_id>, 'lusha')`.
4. Se o consumo não bate com a fatura da Lusha, é bug de log de crédito — abrir
   issue com `docs/auditoria-planejado/06-backend-banco.md` (D2-8).

### 4.5 Webhook não chega no cliente (SEV2)

1. `SELECT * FROM webhook_deliveries WHERE status <> 'delivered'
   ORDER BY created_at DESC LIMIT 20;`
2. Cron `webhook-dispatcher-1min` rodou? (2.2)
3. `webhooks.secret`/URL errada → o cliente recebe 401/404 e a entrega fica em
   retry até o limite.

### 4.6 Acesso cross-org suspeito (SEV1 — segurança)

1. **Não** apague `audit_logs` / `org_violation_alerts` — é a evidência.
2. `SELECT * FROM org_violation_alerts ORDER BY triggered_at DESC LIMIT 20;`
3. Identificar o `user_id` e **desativar o acesso**: remover de
   `organization_members` (cascade de sessão na próxima revalidação) ou banir em
   `auth.users` pelo Dashboard.
4. Rotacionar qualquer `api_key` da organização afetada (`api_keys`).
5. Seguir LGPD: registrar em `docs/LGPD.md` se houve dado pessoal exposto.

### 4.7 Banco lento / queries travadas (SEV2)

1. `SELECT pid, now() - query_start AS dur, state, left(query, 120)
   FROM pg_stat_activity WHERE state <> 'idle' AND now() - query_start > interval '30 seconds'
   ORDER BY dur DESC;`
2. Transação que não fecha (`state = 'idle in transaction'`) é o caso mais comum;
   identificar a origem antes de encerrar com `pg_cancel_backend`.
3. Se a causa for índice faltando, a correção é migration — nunca `CREATE INDEX`
   manual em produção.

---

## 5. Escalonamento

| Quando | Para quem | Como |
|---|---|---|
| Qualquer SEV1 | Dono do negócio, imediato | Mensagem direta com: severidade, sintoma, o que já foi checado, ETA da próxima atualização |
| SEV2 sem causa em 1 h | Dono | idem |
| Suspeita de violação de dado (LGPD) | Dono + encarregado (`ti@promobrindes.com.br`), **imediato** | §6.1 deste runbook — o prazo de 3 dias úteis para ANPD e titulares corre do momento em que a organização soube |
| Mudança de infra / segredo / CI | Dono | regra 8 do fluxo Git |
| Cliente reclamando publicamente | Dono | `/status` atualizado antes de responder imprensa |

**Atualização de status:** cadência fixa por severidade — SEV1 a cada 30 min,
SEV2 a cada 2 h, SEV3 no fechamento do dia. Atualização vazia ("ainda
investigando") é melhor que silêncio; silêncio vira segundo incidente.

---

## 6. Comunicação para o cliente

1. Abrir incidente em `/status` (tabela `incidents`) com `is_public = true`,
   `impact` (`none|minor|major|critical`) e `status`
   (`investigating → identified → monitoring → resolved`).
2. Texto: o que o cliente vê, o que ele deve fazer, quando terá notícia nova.
   Sem causa-raiz especulativa, sem nome de fornecedor interno, sem PII.
3. `resolved_at` só quando o sintoma parou de acontecer — não quando o fix foi
   deployado.

---

## 6.1 Incidente com dado pessoal — comunicação à ANPD e aos titulares (LGPD art. 48)

Esta seção nasceu do achado A-154: o runbook mandava avisar dono e encarregado e parava
aí. Faltava o que a lei cobra depois disso. Vale **sempre que houver suspeita de que dado
pessoal foi exposto, alterado, perdido ou acessado por quem não devia** — vazamento,
acesso cross-org (§4.6), token OAuth comprometido, backup exposto, erro de RLS.

> **Prazo e texto legal conferidos em 2026-12-17** contra o Regulamento aprovado pela
> **Resolução CD/ANPD nº 15/2024**. Antes de enviar, o encarregado confirma a redação
> vigente no site da ANPD: regulamento muda e este arquivo não é fonte jurídica.

### Passo 1 — Congelar a prova e marcar a hora (imediato)

1. Não apague `audit_logs`, `org_violation_alerts`, `api_request_logs` nem logs de edge.
2. Anote a **data e hora em que a organização soube** do incidente: é desse instante que
   o prazo legal corre, não da data do ataque.
3. Avise dono e encarregado (`ti@promobrindes.com.br`) — escalonamento da §5.

### Passo 2 — Avaliar risco ao titular (mesmo dia)

Responda por escrito, com evidência (`tabela`, consulta, `arquivo:linha`):

| Pergunta                                                 | Onde olhar                                                               |
| -------------------------------------------------------- | ------------------------------------------------------------------------ |
| Que dado foi atingido e de quantas pessoas?               | `docs/LGPD-ROPA.md` (que tabela guarda o quê) + consulta na tabela atingida |
| Havia dado sensível (art. 5º, II) ou de criança?          | ROPA §4 diz que o inventário não aponta nenhum; confirmar no caso concreto |
| O dado permite fraude, golpe ou acesso a outro sistema?   | token OAuth (`email_accounts.access_token`), `api_keys`, senha             |
| O dado estava criptografado ou pseudonimizado?            | `erase_subject_data` pseudonimiza; backup e banco são cifrados pela plataforma |
| Houve divulgação para fora (publicação, venda, download)? | logs de acesso e do provedor                                              |

**Risco relevante** = resposta "sim" em sensível/criança, volume alto, possibilidade de
fraude ou divulgação externa. Havendo risco relevante, siga para o passo 3. **Não havendo**,
a comunicação pode ser dispensada — mas o registro do passo 5 é obrigatório do mesmo jeito,
com a justificativa de por que não comunicou.

### Passo 3 — Comunicar (prazo: 3 dias úteis do conhecimento)

À **ANPD** e **aos titulares**, no mesmo prazo de 3 dias úteis contados do passo 1
(agente de pequeno porte tem prazo em dobro). Canal da ANPD: peticionamento eletrônico em
`gov.br/anpd` — o encarregado confirma o formulário vigente antes de enviar. Prazo que não
dá para cumprir por falta de informação: comunique o que já se sabe dentro do prazo e
complete depois, dizendo que é comunicação preliminar.

A comunicação precisa conter, no mínimo:

1. descrição do dado atingido e das categorias de titular;
2. número de titulares afetados (ou estimativa, dizendo que é estimativa);
3. medidas técnicas e de segurança usadas para proteger o dado antes do incidente;
4. riscos prováveis para o titular;
5. motivo da demora, quando a comunicação não for imediata;
6. medidas tomadas ou previstas para reverter ou reduzir o efeito sobre o titular;
7. nome e contato do encarregado;
8. data do incidente e data em que a organização soube.

### Passo 4 — Modelos

**Aos titulares** (e-mail direto; quando não houver como individualizar, publicar em
`/status` com `is_public = true` e no site por 30 dias):

```text
Assunto: Comunicado sobre um incidente com seus dados pessoais

Em <data em que soubemos>, identificamos <o que aconteceu, em uma frase, sem jargão>.
Os dados envolvidos foram: <lista exata — ex.: nome, e-mail corporativo e telefone>.
Não foram atingidos: <o que ficou de fora — ex.: senha, dado bancário>.

O que isso pode significar para você: <risco concreto — ex.: receber mensagem se
passando pela empresa>.
O que já fizemos: <ações — ex.: acesso revogado, credencial rotacionada, correção
publicada em <data>>.
O que recomendamos: <ação prática — ex.: desconfiar de mensagem pedindo dado ou
pagamento em nome da empresa>.

Este incidente foi comunicado à Autoridade Nacional de Proteção de Dados (ANPD).
Para qualquer dúvida ou para exercer seus direitos (art. 18 da LGPD), fale com nosso
encarregado: <nome> — ti@promobrindes.com.br.
```

**À ANPD**: mesmos oito itens do passo 3, preenchidos no formulário. Anexe a linha do
tempo do post-mortem (§7) — ela já tem as horas em UTC.

### Passo 5 — Registrar (obrigatório, inclusive quando NÃO comunicar)

Todo incidente entra em `docs/lgpd/registro-de-incidentes.md`, **comunicado ou não**, e o
registro é mantido por **no mínimo 5 anos**. Sem esse registro, a decisão de não comunicar
fica sem defesa.

### Passo 6 — Depois

- Post-mortem da §7 é obrigatório para incidente com dado pessoal, qualquer que seja a severidade.
- Revisar `docs/LGPD-DPIA.md` (o próprio DPIA manda revisar após incidente) e, se o
  incidente envolveu operador, a ficha dele em `docs/LGPD-DPA.md`.

---

## 7. Post-mortem — obrigatório para SEV1 e SEV2

Prazo: **2 dias úteis** para SEV1, **5 dias úteis** para SEV2.
Sem culpados: o documento é sobre o sistema, não sobre a pessoa.

Modelo:

```markdown
# Post-mortem — <título> (<AAAA-MM-DD>)

## Resumo
Uma frase: o que quebrou, por quanto tempo, quem foi afetado.

## Impacto
- Duração (UTC e BRT), janela exata
- Organizações/usuários afetados (contagem, não nome)
- Dado perdido/exposto? (sim/não + o que)
- Receita/contrato em risco

## Linha do tempo (UTC)
| Hora | Evento | Quem |
|---|---|---|
| 00:55 | Alerta de DLQ na `notifications` | sistema |
| 01:05 | Diagnóstico: ... | ... |
| 01:40 | Contenção aplicada | ... |
| 02:10 | Resolvido | ... |

## Causa-raiz
O que exatamente falhou. Cite arquivo:linha, migration, ou commit quando for
código. "Instabilidade" não é causa-raiz.

## Detecção
Como descobrimos. Se foi o cliente quem avisou, este item é uma ação.

## O que funcionou / o que atrapalhou

## Ações
| Ação | Tipo (prevenção/detecção/mitigação) | Responsável | Prazo | Issue |
|---|---|---|---|---|

## Lições
```

O post-mortem vira commit em `docs/incidentes/<AAAA-MM-DD>-<slug>.md` e as ações
entram como issue — ação sem dono e sem prazo não conta como ação.

---

## 8. Depois do incidente

- [ ] `/status` com `resolved_at` preenchido e postmortem público (se SEV1/SEV2).
- [ ] Post-mortem commitado e revisado com o dono.
- [ ] Ações abertas como issue, com prazo.
- [ ] Se a causa foi falta de alerta: ajustar `*_alert_settings` e reavaliar a
      lacuna de canal externo (seção 3).
- [ ] Se a causa foi código: branch `fix:` nova, com teste que reproduz o
      incidente.