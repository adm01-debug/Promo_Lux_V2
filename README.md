# LUX IA — Sistema de Prospecção B2B Inteligente

> Plataforma de automação de raspagem, enriquecimento e scoring de empresas com IA integrada.

[![Built with Lovable](https://img.shields.io/badge/Built%20with-Lovable-ff69b4)](https://lovable.dev)

---

## Índice

- [Visão Geral](#visão-geral)
- [Auditoria Enterprise](#auditoria-enterprise)
- [Arquitetura](#arquitetura)
- [Stack Tecnológico](#stack-tecnológico)
- [Setup Local](#setup-local)
- [Estrutura do Projeto](#estrutura-do-projeto)
- [Edge Functions](#edge-functions)
- [Banco de Dados](#banco-de-dados)
- [Autenticação e Segurança](#autenticação-e-segurança)
- [Testes](#testes)
- [Design System](#design-system)
- [Deploy](#deploy)

---

## Visão Geral

LUX IA é um sistema de prospecção B2B que automatiza:

1. **Raspagem** — Coleta empresas via Google Maps (GMaps Scraper)
2. **Enriquecimento** — Extrai emails, telefones, websites e metadados
3. **Scoring IPC** — Classifica empresas por Ideal Customer Profile (0–100)
4. **Workflows** — Pipelines automatizados: raspar → enriquecer → pontuar
5. **Agente IA** — Chat inteligente com contexto do banco de dados
6. **Campanhas** — Gestão de outreach com métricas de conversão
7. **Sinais de Intenção** — Monitoramento de atividades de prospects
8. **Stakeholders** — Mapeamento de decisores por empresa

---

## Auditoria Enterprise

O sistema passa por auditorias regulares de conformidade, segurança e qualidade.

- **Relatório Completo (Markdown)**: [docs/AUDITORIA_FINAL_LUX_IA.md](docs/AUDITORIA_FINAL_LUX_IA.md)
- **Relatório para Impressão (PDF)**: [docs/AUDITORIA_FINAL_LUX_IA.pdf](docs/AUDITORIA_FINAL_LUX_IA.pdf)

---

## Arquitetura

```
┌─────────────────────────────────────────────┐
│             Frontend (Vercel)                │
│  React 19 + Vite 8 + Tailwind 4 + TypeScript │
│  SPA com lazy loading e code splitting       │
└──────────────┬──────────────────────────────┘
               │ HTTPS (JWT Bearer)
┌──────────────▼──────────────────────────────┐
│                  Supabase                    │
│                                              │
│  ┌────────────┐  ┌───────────────────────┐  │
│  │  Auth      │  │  PostgreSQL + RLS     │  │
│  │            │  │  (por organização)    │  │
│  └────────────┘  └───────────────────────┘  │
│                                              │
│  ┌────────────────────────────────────────┐  │
│  │  Edge Functions (Deno) + pg_cron       │  │
│  └────────────────────────────────────────┘  │
│                                              │
│  ┌────────────┐  ┌───────────────────────┐  │
│  │  Realtime  │  │  Modelo de IA         │  │
│  │  (canais   │  │  (padrão: Lovable AI  │  │
│  │  privados) │  │  Gateway, Gemini)     │  │
│  └────────────┘  └───────────────────────┘  │
└──────────────┬──────────────────────────────┘
               │
┌──────────────▼──────────────────────────────┐
│  Serviços externos: GMaps Scraper, Lusha,    │
│  CNPJá e outros (docs/agentes/               │
│  servicos-externos.md)                       │
└──────────────────────────────────────────────┘
```

### Fluxo de Dados

1. Usuário configura IPC (setores, locais, critérios)
2. Cria um job de raspagem ou workflow automatizado
3. Edge function `gmaps-proxy` envia job para API externa
4. Resultados são sincronizados, empresas criadas com scoring IPC
5. Realtime (canais privados) atualiza a UI em tempo real
6. Agente IA consulta dados para responder perguntas e sugerir ações

---

## Stack Tecnológico

| Camada       | Tecnologia                                    |
|-------------|------------------------------------------------|
| Framework   | React 19 + TypeScript 6                        |
| Build       | Vite 8                                         |
| Estilização | Tailwind CSS v4 + shadcn/ui                    |
| Estado      | TanStack React Query + Context API             |
| Roteamento  | React Router DOM v7                            |
| Backend     | Supabase (PostgreSQL + Auth)                    |
| Serverless  | Edge Functions (Deno runtime)                   |
| IA          | Configurável; padrão: Lovable AI Gateway        |
| Realtime    | Supabase Realtime (canais privados)             |
| Testes      | Vitest + Testing Library + Playwright           |
| Animações   | Framer Motion                                   |
| Gráficos    | Recharts                                        |
| Tema        | next-themes (dark mode padrão)                  |

---

## Setup Local

### Pré-requisitos

- Node.js 22.19 ou superior (`engines` do `package.json`)
- Git

### Instalação

```bash
git clone <repo-url>
cd lux-ia
npm ci --legacy-peer-deps
```

### Desenvolvimento

```bash
npm run dev   # Inicia dev server em localhost:8080
```

### Testes

```bash
npm run test         # Vitest (front e edge functions)
npm run test:e2e     # E2E (Playwright)
```

### Build

```bash
npm run build
npm run preview      # Preview do build local
```

---

## Estrutura do Projeto

```
src/
├── App.tsx                    # Rotas, providers, ErrorBoundary
├── main.tsx                   # Entry point
├── index.css                  # Design tokens CSS (gold theme)
├── contexts/
│   └── AuthContext.tsx         # Auth state + session management
├── components/
│   ├── lux/                   # Componentes de domínio
│   │   ├── DashboardView      # Dashboard principal
│   │   ├── CompaniesView      # Lista de empresas
│   │   ├── WorkflowsView      # Gestão de workflows
│   │   ├── CampaignsView      # Campanhas de outreach
│   │   ├── AIAgentView        # Chat com IA
│   │   ├── GmapsScraperView   # Raspagem Google Maps
│   │   ├── ICPConfigView      # Configuração IPC
│   │   ├── AnalyticsView      # Analytics e relatórios
│   │   ├── SettingsView       # Configurações do usuário
│   │   ├── layout/            # Sidebar + Header
│   │   └── __tests__/         # Testes unitários
│   └── ui/                    # shadcn/ui components
├── hooks/                     # Custom hooks (realtime, data, UI)
├── lib/                       # APIs, schemas, utils
├── integrations/supabase/     # Client + types (auto-gerados)
└── pages/                     # Páginas roteadas

supabase/functions/  (algumas; a pasta tem todas)
├── ai-agent/       # Chat IA com contexto
├── gmaps-proxy/    # Proxy para GMaps Scraper
├── workflow-engine/# Motor de workflows
└── rls-tests/      # Testes de RLS
```

---

## Edge Functions

Veja [docs/edge-functions.md](docs/edge-functions.md) para documentação detalhada. A tabela abaixo mostra só
alguns exemplos; a lista completa é a pasta `supabase/functions/`.

| Função            | Método     | Descrição                              |
|-------------------|-----------|----------------------------------------|
| `ai-agent`        | POST      | Chat IA com contexto do banco          |
| `gmaps-proxy`     | GET/POST/DELETE | CRUD de jobs + sync de resultados |
| `workflow-engine` | GET/POST/DELETE | Pipeline: raspar→enriquecer→pontuar |
| `rls-tests`       | POST      | Testes automatizados de isolamento RLS |

---

## Banco de Dados

### Tabelas Principais

Exemplos; o schema completo e as contagens de hoje ficam em `docs/contexto/supabase/README.md`, na branch
gerada `contexto`.

| Tabela             | Propósito                         |
|--------------------|------------------------------------|
| `companies`        | Empresas prospectadas              |
| `workflows`        | Definições de pipelines            |
| `workflow_runs`    | Execuções de workflows             |
| `campaigns`        | Campanhas de outreach              |
| `scrape_jobs`      | Jobs de raspagem                   |
| `scrape_results`   | Resultados brutos de raspagem      |
| `intent_signals`   | Sinais de intenção de compra       |
| `stakeholders`     | Decisores/contatos por empresa     |
| `ipc_config`       | Configurações de IPC scoring       |
| `notifications`    | Notificações do sistema            |
| `profiles`         | Perfis de usuário                  |
| `agent_chat_messages` | Histórico do chat com IA        |

### RLS (Row-Level Security)

As tabelas de `public` têm RLS habilitado. O isolamento dos dados de negócio é por **organização**
(`organization_id`, com `is_org_member` / `has_org_role` nas políticas); dados pessoais de um usuário usam
`auth.uid()`. Ver [ADR-007](docs/adr/007-multi-tenant-defense-in-depth.md) e `src/integrations/supabase/withOrg.ts`.

---

## Autenticação e Segurança

- **Auth**: Supabase Auth
- **Edge functions**: cada uma aplica o próprio portão (JWT, chave de rotina, chave de API ou assinatura);
  `verify_jwt` por função em `supabase/config.toml`
- **CORS**: lista de origens em `supabase/functions/_shared/cors.ts`
- **Validação de entrada**: Zod, com formato único de erro em `_shared/contrato.ts`, nas funções que o usam
- **RLS**: isolamento por organização
- **Logging**: JSON estruturado nas edge functions, sem `console.log` em produção
- **Error Boundary**: Fallback gracioso para erros React

---

## Testes

- **Unidade** (Vitest + Testing Library), com catraca de cobertura (`npm run test:coverage`)
- **E2E** (Playwright) — parte das specs roda no CI
- **RLS** (edge function `rls-tests`, exige Supabase local)

---

## Design System

- **Tema**: Dark mode, accent dourado (#D4A520)
- **Background**: ~#0A0D14 com glass morphism
- **Tipografia**: Space Grotesk + JetBrains Mono
- **Tokens**: CSS custom properties → `tailwind.config.ts`

---

## Deploy

Deploy automático via **Vercel** (projeto `juca1/promo-lux-v2`) a cada merge em `main` (`vercel.json` na raiz: build `npm run build`, output `dist`).

- **Produção**: `https://promo-lux-v2.vercel.app`

**Lovable** foi a plataforma original de deploy e segue **abandonada** — o bundle que ela ainda serve (`lux-ai-company-finder.lovable.app`) está defasado (sem Admin/Monitoring/CNPJ). Não use como referência; o smoke diário (`production-smoke.yml`) monitora a paridade Vercel ↔ main.

---

## ADRs

Veja [docs/adr/](docs/adr/) para Architecture Decision Records:

- [ADR-001: Design system gold/dark](docs/adr/001-design-system.md)
- [ADR-002: RLS por user_id](docs/adr/002-rls-isolation.md)
- [ADR-003: Edge functions como proxy](docs/adr/003-edge-functions-proxy.md)
- [ADR-004: Realtime privado](docs/adr/004-private-realtime-channels.md)
- [ADR-005: Lovable AI Gateway](docs/adr/005-ai-gateway.md)
- [ADR-006: Structured logging](docs/adr/006-structured-logging.md)
- [ADR-007: Isolamento multi-tenant](docs/adr/007-multi-tenant-defense-in-depth.md)
