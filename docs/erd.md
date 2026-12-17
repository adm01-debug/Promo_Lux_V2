# 🗺️ Diagrama Entidade-Relacionamento (ERD)

Recorte do banco do LUX IA: as tabelas que sustentam prospecção, campanhas, vendas e automação.

> **Refeito em 2026-12-17 a partir das chaves estrangeiras reais** (snapshot de produção em
> `origin/contexto:docs/contexto/supabase/snapshot.json`, projeto `pttzwlbidamibjssqiqb`).
> O diagrama anterior mostrava três ligações que **não existem no banco**:
> `organizations → profiles` (o vínculo da pessoa com a organização é `organization_members`;
> `profiles.id` aponta para `auth.users.id`), `profiles → user_roles` (`user_roles.user_id`
> também aponta para `auth.users`) e `campaigns → workflow_runs` (uma execução pertence a um
> **workflow**, não a uma campanha). O número de tabelas também estava velho.
>
> Medido hoje em produção: **146 tabelas** e **11 visões** em `public`, todas as 146 com RLS
> ligada, e **189 chaves estrangeiras**. O diagrama abaixo é um recorte didático de 19 dessas
> tabelas; a lista completa está em `docs/contexto/supabase/tables.md` (gerado) e o significado
> de cada tabela está no próprio banco, em `COMMENT ON TABLE`.

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERS : "tem_membro"
    ORGANIZATIONS ||--o{ COMPANIES : "gerencia"
    ORGANIZATIONS ||--o{ CAMPAIGNS : "executa"
    ORGANIZATIONS ||--o{ DEALS : "rastreia"
    ORGANIZATIONS ||--o{ DEAL_STAGES : "define"
    ORGANIZATIONS ||--o{ WORKFLOWS : "automatiza"
    ORGANIZATIONS ||--o{ SCRAPE_JOBS : "raspa"
    ORGANIZATIONS ||--o{ EMAIL_ACCOUNTS : "envia_por"
    ORGANIZATIONS ||--o{ AUDIT_LOGS : "registra"

    COMPANIES ||--o{ STAKEHOLDERS : "tem_contato"
    COMPANIES ||--o{ SCRAPE_RESULTS : "originada_de"
    COMPANIES ||--o{ DEALS : "origina"
    STAKEHOLDERS ||--o{ DEALS : "participa"
    DEAL_STAGES ||--o{ DEALS : "classifica"

    CAMPAIGNS ||--o{ CAMPAIGN_RECIPIENTS : "aborda"
    CAMPAIGN_RECIPIENTS ||--o{ CAMPAIGN_MESSAGES : "recebe"
    CAMPAIGN_RECIPIENTS ||--o{ CAMPAIGN_EVENTS : "gera"
    CAMPAIGN_MESSAGES ||--o{ CAMPAIGN_REPLIES : "e_respondida_por"
    EMAIL_ACCOUNTS ||--o{ CAMPAIGN_MESSAGES : "entrega"
    COMPANIES ||--o{ CAMPAIGN_RECIPIENTS : "e_publico_de"
    STAKEHOLDERS ||--o{ CAMPAIGN_RECIPIENTS : "e_publico_de"

    WORKFLOWS ||--o{ WORKFLOW_RUNS : "executa"
    SCRAPE_JOBS ||--o{ SCRAPE_RESULTS : "contém"

    ORGANIZATIONS {
        uuid id PK
        string name
        string slug
        uuid owner_id
        boolean ip_allowlist_enabled
        boolean mfa_required
        boolean cnpj_auto_enrich_enabled
    }

    ORGANIZATION_MEMBERS {
        uuid id PK
        uuid organization_id FK
        uuid user_id "auth.users"
        app_role role "admin|manager|sdr|viewer"
        timestamp deleted_at "soft delete"
    }

    COMPANIES {
        uuid id PK
        uuid organization_id FK
        string name
        string sector
        string website
        numeric ipc_score
        int version "trava otimista"
        timestamp deleted_at "soft delete"
    }

    STAKEHOLDERS {
        uuid id PK
        uuid organization_id FK
        uuid company_id FK
        string full_name
        string email
        string linkedin_url
    }

    CAMPAIGNS {
        uuid id PK
        uuid organization_id FK
        string name
        string status
        jsonb sequence "passos da sequência"
    }

    CAMPAIGN_RECIPIENTS {
        uuid id PK
        uuid organization_id FK
        uuid campaign_id FK
        uuid company_id FK
        uuid stakeholder_id FK
        string email
        string status
        int current_step
    }

    CAMPAIGN_MESSAGES {
        uuid id PK
        uuid campaign_id FK
        uuid recipient_id FK
        uuid email_account_id FK
        int step_index
        string delivery_status
    }

    CAMPAIGN_REPLIES {
        uuid id PK
        uuid recipient_id FK
        uuid message_id FK
        string from_email
        string body_text
    }

    DEALS {
        uuid id PK
        uuid organization_id FK
        uuid company_id FK
        uuid stakeholder_id FK
        uuid stage_id FK
        numeric value
        int version
    }

    WORKFLOW_RUNS {
        uuid id PK
        uuid organization_id FK
        uuid workflow_id FK
        string status "pending|running|paused|completed|failed"
        timestamp waiting_until "espera entre passos"
    }

    SCRAPE_JOBS {
        uuid id PK
        uuid organization_id FK
        string status "pending|running|completed|failed"
        string source "gmaps"
        jsonb config
    }
```

## O que cada uma guarda

- **organizations** — workspace do cliente; raiz do isolamento multi-tenant.
- **organization_members** — quem pertence a qual organização e com que papel. É esta tabela que
  as políticas de acesso (RLS) consultam, não `profiles`.
- **companies** — empresa prospectada, com nota IPC e ciclo de vida.
- **stakeholders** — pessoa de contato dentro da empresa.
- **campaigns / campaign_recipients / campaign_messages / campaign_replies / campaign_events** —
  a campanha, quem ela aborda, o que foi enviado em cada passo, o que voltou e o rastreio de
  abertura e clique.
- **deals / deal_stages** — funil de vendas da organização.
- **workflows / workflow_runs** — a automação e cada execução dela, inclusive a pausa do passo
  "Aguardar" (`status='paused'` + `waiting_until`).
- **scrape_jobs / scrape_results** — raspagem pedida e o que ela trouxe.
- **email_accounts** — caixa conectada que envia a campanha e lê as respostas.
- **audit_logs** — trilha imutável por organização (só insere).

## Como conferir este diagrama

As ligações saem das chaves estrangeiras do banco, não da memória de ninguém:

```bash
git fetch origin contexto
git show origin/contexto:docs/contexto/supabase/snapshot.json > /tmp/snap.json
python3 -c "import json;d=json.load(open('/tmp/snap.json'));print([(c['table'],c['columns'],c['ref_table']) for c in d['db']['constraints'] if c['type']=='FOREIGN KEY'])"
```
