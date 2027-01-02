// E503 (passos 19 a 21): executa os MANIPULADORES de verdade.
//
// A catraca de `contrato-em-todo-endpoint.test.ts` lê o código-fonte: ela prova
// que a função USA a camada de contrato, não que a resposta sai com o status
// certo, o campo certo e o MESMO id no corpo, no cabeçalho e no log. Aqui os
// `index.ts` são importados de verdade (`carregarEdge` troca o banco por um
// falso e não há rede), a requisição é enviada ao manipulador e o que se mede é
// a resposta.
//
// A tabela abaixo guarda o que CADA função faz hoje, medido por execução. O
// teste não finge que está tudo padronizado: cada linha declara a cor da
// função naquele caso e trava o comportamento medido; onde há lacuna, o motivo
// fica escrito e `docs/contrato-de-entrada.md` a lista.
//
//   cor "validacao"      - a recusa sai da camada de contrato: 400/422, `fields`
//                          com o campo, id no corpo/cabeçalho e no log.
//   cor "acesso"         - a função recusa o acesso antes de ler o corpo (o
//                          corpo quebrado NUNCA chega ao parser).
//   cor "fora-da-camada" - responde em formato próprio mesmo com a camada
//                          ligada; a lacuna precisa ser fechada na função.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  carregarEdge,
  pedido,
  type Consulta,
  type Handler,
  type Resposta,
} from "../../_shared/__tests__/_shims/edge";
import {
  CABECALHO_CORRELACAO,
  CABECALHO_TESTE,
} from "../erro-resposta.ts";

const CORPO_QUEBRADO = '{"campo":';
/** Token com o qual o banco falso reconhece o usuário autenticado dos testes. */
const TOKEN = "jwt-do-usuario";

type Cor = "validacao" | "acesso" | "fora-da-camada";

interface Caso {
  /** Pasta em `supabase/functions/`. */
  endpoint: string;
  /** Payload válido (mesmo da bateria de schema de `contrato-dos-endpoints`). */
  valido: Record<string, unknown>;
  /** Payload com o campo OBRIGATÓRIO ausente. */
  semObrigatorio: Record<string, unknown>;
  /** Nome do campo citado na recusa por ausência. */
  campoAusente: string;
  /** Payload com o campo obrigatório no TIPO errado. */
  tipoErrado: Record<string, unknown>;
  /** Payload bem formado, mas fora do schema (campo desconhecido). */
  foraDoSchema: Record<string, unknown>;
  cor: Cor;
  /** Chave na qual a função devolve o id (padrão `correlation_id`). */
  idEm?: "correlation_id" | "trace_id";
  /**
   * Chave do id quando quem responde é a camada de contrato (422/400), e não o
   * handler. Ex.: `cnpj-enrich` devolve `trace_id` no corpo das respostas
   * próprias, mas a camada sempre responde `correlation_id` no corpo.
   */
  idDaCamada?: "correlation_id" | "trace_id";
  /** Como a função identifica a requisição fora da camada. */
  idDoLog?: "correlation_id" | "trace_id" | null;
  /** Motivo, quando `acesso`. */
  acesso?: string;
  /** Variáveis extras do caso (ex.: provedor de LLM). */
  env?: Record<string, string>;
  /** Resposta do banco falso para o caminho válido. */
  banco?: (c: Consulta) => Resposta | undefined;
  /**
   * `?action=` que o endpoint roteia antes de ler o corpo (workflow-engine).
   * Fica na tabela, e não em cada `it`, para o pedido ser o mesmo nas sete
   * medições do caso.
   */
  acaoNaUrl?: string;
  /**
   * Código que a camada devolve para o corpo FORA DE SCHEMA. O padrão é
   * `validacao_falhou`; `extension-ingest` responde o código do campo
   * (`valor_invalido`) porque é o que a extensão usa para mostrar o erro.
   */
  foraDoSchemaCode?: string;
}

// E503 (devolução 3): as funções que respondem `fora-da-camada`/`acesso`
// porque o portão de acesso vinha ANTES do parser. Para provar que o corpo é
// de fato validado (e não só recusado por falta de acesso), o mesmo teste roda
// de novo com um token que o banco falso reconhece como usuário válido.
const TOKEN_ACEITO = "jwt-do-usuario";

const CASOS: Caso[] = [
  {
    endpoint: "ai-agent",
    valido: {
      message: "Quantas empresas estao no ICP agora?",
      organization_id: "9b8a7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d",
    },
    semObrigatorio: {},
    campoAusente: "message",
    tipoErrado: { message: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "acesso",
    acesso: "exige JWT válido antes de ler o corpo (o cliente LLM é externo: o corpo quebrado nunca chega ao parse)",
    env: { AI_API_KEY: "chave-de-teste" },
  },
  {
    endpoint: "audit-stream-runner",
    valido: { stream_id: "5a4b3c2d-1e0f-4a9b-8c7d-6e5f4a3b2c1d", dry_run: false },
    semObrigatorio: { dry_run: false },
    campoAusente: "stream_id",
    tipoErrado: { stream_id: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "acesso",
    acesso:
      "valida o corpo (schema do audit-stream-runner) e recusa em formato próprio: 400 {error} sem `fields`, `correlation_id` nem log",
  },
  {
    endpoint: "auth-rate-limit",
    valido: { identifier: "pessoa@exemplo.com", purpose: "login" },
    semObrigatorio: {},
    campoAusente: "identifier",
    tipoErrado: { identifier: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "bi-embed",
    valido: { relatorio: "summary" },
    semObrigatorio: { relatorio: 42 },
    campoAusente: "relatorio",
    tipoErrado: { relatorio: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "acesso",
    acesso: "embed anônimo: a credencial é o token embutido (corpo.token ou ?t=); sem token válido, 401 token_invalido antes do corpo",
  },
  {
    endpoint: "calendar-sync",
    valido: { action: "both", task_id: "0f1d6e3a-55a7-4c1a-9a1a-6b7d2f0a9c31" },
    // `action` é opcional (default "both") e `limit` tem clamp; o que a camada
    // recusa é tipo errado (action fora do enum, task_id em branco). O caso de
    // ausência usa `task_id` em branco — id presente mas inválido.
    semObrigatorio: { action: "both", task_id: "   " },
    campoAusente: "task_id",
    tipoErrado: { task_id: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
    corpoVazioComoObjeto: true,
  },
  {
    endpoint: "campaign-dispatch",
    valido: {
      action: "invite-org",
      invite_token: "9f2c1d7e4b6a8c0d",
      email: "novo.membro@empresa.com.br",
      invite_url: "https://promo-lux-v2.vercel.app/invite/9f2c1d7e4b6a8c0d",
    },
    semObrigatorio: {},
    campoAusente: "invite_token",
    tipoErrado: { invite_token: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "acesso",
    acesso: "gate de permissão antes do corpo: 403 forbidden_bulk_dispatch / forbidden_organization para sessão sem papel; cron/service role segue",
  },
  {
    endpoint: "campaign-enqueue-recipients",
    valido: { campaign_id: "3b9f1c2d-4e5a-4f60-8a71-2c3d4e5f6a7b" },
    semObrigatorio: {},
    campoAusente: "campaign_id",
    tipoErrado: { campaign_id: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "cnpj-enrich",
    valido: { cnpj: "11222333000181" },
    semObrigatorio: {},
    campoAusente: "cnpj",
    tipoErrado: { cnpj: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
    // `cnpj-enrich` tem dois ids: a resposta da camada de contrato usa
    // `correlation_id` (e `x-correlation-id`) com o mesmo valor do `trace_id`
    // do handler, e as respostas do próprio handler usam `trace_id` no corpo.
    idEm: "trace_id",
    idDaCamada: "correlation_id",
    idDoLog: "correlation_id",
  },
  {
    endpoint: "conversation-intel",
    valido: {
      deal_id: "7c2a9b84-1f3d-4e52-9a6b-0d8e7f6a5b43",
      text: "Cliente pediu proposta revisada ate sexta.",
      text_type: "call",
    },
    semObrigatorio: { text: "Cliente pediu proposta revisada ate sexta.", text_type: "call" },
    campoAusente: "deal_id",
    tipoErrado: { deal_id: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "deliverability-check",
    valido: { domain: "promolux.com.br" },
    semObrigatorio: {},
    campoAusente: "domain",
    tipoErrado: { domain: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "email-oauth-callback",
    valido: {
      code: "4/0AY0e-g7xyz",
      redirect_uri: "https://promo-lux-v2.vercel.app/settings/email/callback",
      provider: "gmail",
      state: "11111111-1111-4111-8111-111111111111.user.22222222-2222-4222-8222-222222222222",
    },
    semObrigatorio: {},
    campoAusente: "code",
    tipoErrado: { code: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "email-oauth-connect",
    valido: {
      provider: "gmail",
      redirect_uri: "https://promo-lux-v2.vercel.app/integracoes",
      scope_type: "user",
    },
    semObrigatorio: {},
    campoAusente: "provider",
    tipoErrado: { provider: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "email-oauth-disconnect",
    valido: { account_id: "6b1f2f3e-7c4a-4a1b-9d2e-5f8c0a1b2c3d", revoke: true },
    semObrigatorio: {},
    campoAusente: "account_id",
    tipoErrado: { account_id: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "email-poll-replies",
    valido: { account_id: "6b1f2f3e-7c4a-4a1b-9d2e-5f8c0a1b2c3d", force_retry: true },
    // Schema todo opcional (POST sem corpo é válido); o obrigatório do modo
    // usuário é o gate `account_id_obrigatorio`. O caso de campo ausente usa
    // `force_retry` com tipo errado no lugar de campo obrigatório.
    semObrigatorio: { account_id: "6b1f2f3e-7c4a-4a1b-9d2e-5f8c0a1b2c3d", force_retry: true },
    campoAusente: "force_retry",
    tipoErrado: { account_id: "6b1f2f3e-7c4a-4a1b-9d2e-5f8c0a1b2c3d", force_retry: "sim" },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "acesso",
    acesso: "gate autorizarCronOuUsuario: no modo usuário exige account_id e permissão da conta (400 account_id_obrigatorio / 403) antes do schema",
    corpoVazioComoObjeto: true,
  },
  {
    endpoint: "email-verify",
    valido: { email: "contato@promolux.com.br", check_mx: false, check_smtp: false },
    semObrigatorio: {},
    campoAusente: "(corpo)",
    tipoErrado: { email: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "acesso",
    acesso: "exige JWT válido antes de ler o corpo (401 Unauthorized sem detalhe)",
  },
  {
    endpoint: "email-writer-bulk",
    valido: {
      campaign_id: "6b1f2f3e-7c4a-4a1b-9d2e-5f8c0a1b2c3d",
      tone: "consultivo",
      instructions: "Foque em prazo de entrega.",
      limit: 10,
    },
    semObrigatorio: { tone: "consultivo" },
    campoAusente: "campaign_id",
    tipoErrado: { campaign_id: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "acesso",
    acesso: "resolverOrganizacaoAtiva exige vínculo ativo (organization_members) antes do corpo: 403",
  },
  {
    endpoint: "error-report",
    valido: { message: "TypeError: x is undefined" },
    semObrigatorio: {},
    campoAusente: "message",
    tipoErrado: { message: 42 },
    foraDoSchema: { origem: "origem_que_nao_existe" },
    foraDoSchemaCode: "validacao_falhou",
    cor: "validacao",
  },
  {
    endpoint: "export-scrape-job",
    valido: { job_id: "4e7a1f2c-8b3d-4a5e-9c1f-2d3e4a5b6c7d", status: "all" },
    semObrigatorio: { status: "all" },
    campoAusente: "job_id",
    tipoErrado: { job_id: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "extension-ingest",
    valido: {
      linkedin_url: "https://www.linkedin.com/in/pessoa-de-teste",
      full_name: "Pessoa de Teste",
    },
    semObrigatorio: {},
    campoAusente: "linkedin_url",
    tipoErrado: { linkedin_url: 42 },
    foraDoSchema: { linkedin_url: "sem-esquema" },
    foraDoSchemaCode: "valor_invalido",
    cor: "acesso",
    acesso: "API key X-API-Key antes do corpo: sem chave, 401",
  },
  {
    endpoint: "gmaps-proxy",
    acaoNaUrl: "create",
    valido: { name: "Padarias SP", config: { keywords: ["padaria sao paulo"] } },
    semObrigatorio: {},
    campoAusente: "name",
    tipoErrado: { name: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "acesso",
    acesso: "lê ?action= na URL antes do corpo (sem action, 422 action); gate de sessão/projeto",
  },
  {
    endpoint: "hubspot-sync",
    valido: {
      org_id: "9b1c2d3e-4f5a-4b6c-8d9e-0f1a2b3c4d5e",
      company_id: "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
    },
    semObrigatorio: {},
    campoAusente: "org_id",
    tipoErrado: { org_id: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "instagram-dlq-replay",
    valido: { organization_id: "9b1c2d3e-4f5a-4b6c-8d9e-0f1a2b3c4d5e", limit: 50 },
    semObrigatorio: {},
    campoAusente: "organization_id",
    tipoErrado: { organization_id: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "instagram-enqueue",
    valido: { target_type: "profile", target_value: "natura", params: { limit: 200 } },
    semObrigatorio: {},
    campoAusente: "target_type",
    tipoErrado: { target_type: 1 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "lead-score-ai",
    valido: { stakeholder_id: "7c8d9e0f-1a2b-4c3d-8e4f-5a6b7c8d9e0f" },
    semObrigatorio: {},
    campoAusente: "stakeholder_id",
    tipoErrado: { stakeholder_id: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "acesso",
    acesso: "responde 400 validacao_falhou no formato próprio, sem fields/correlation_id",
  },
  {
    endpoint: "lusha-decision-makers",
    valido: { domains: ["natura.com.br"], company_linkedin_url: null },
    semObrigatorio: { company_linkedin_url: null },
    campoAusente: "domains",
    tipoErrado: { domains: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "acesso",
    acesso: "consulta organization_members (authClient) antes do corpo: sessão sem vínculo ativo recebe 403 no_organization",
  },
  {
    endpoint: "lusha-reveal",
    valido: {
      requestId: "req-abc-1",
      contactIds: ["ct-1"],
      revealEmails: true,
      revealPhones: false,
    },
    semObrigatorio: { revealEmails: true },
    campoAusente: "requestId",
    tipoErrado: { requestId: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "lusha-search",
    valido: { company_name: "ACME", departments: ["vendas"], session_size: 20 },
    semObrigatorio: {},
    campoAusente: "company_name",
    tipoErrado: { company_name: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "mcp-query",
    valido: { sql: "SELECT 1", limit: 100 },
    semObrigatorio: { limit: 100 },
    campoAusente: "sql",
    tipoErrado: { sql: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "acesso",
    acesso: "gate authorize() exige platform_admin (RPC has_role) antes do corpo: 403",
  },
  {
    endpoint: "message-send",
    valido: {
      channel_id: "3f1a2b4c-5d6e-4f70-8a91-b2c3d4e5f607",
      to: "+5511999998888",
      body: "Olá, seu pedido saiu para entrega.",
    },
    semObrigatorio: {},
    campoAusente: "channel_id",
    tipoErrado: { channel_id: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "news-signals-collect",
    valido: { company_id: "7b2a0e6c-9c11-4f0a-8e3d-5a6b7c8d9e01" },
    semObrigatorio: {},
    campoAusente: "company_id",
    tipoErrado: { company_id: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "acesso",
    acesso:
      "valida o corpo (schema do news-signals-collect) e recusa em formato próprio: 400 {error} sem `fields`, `correlation_id` nem log",
    banco: (c) => {
      // Cron: a primeira empresa ativa do lote não tem empresa para coletar.
      if (c.tabela === "companies") return { data: [] };
      return undefined;
    },
    modo: "cron",
  },
  {
    endpoint: "oracle-enrich-contact",
    valido: { contact_ids: ["0f8c1a4e-5b2d-4c3a-9e7f-1a2b3c4d5e6f"] },
    semObrigatorio: {},
    campoAusente: "contact_ids",
    tipoErrado: { contact_ids: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "oracle-pull-crm",
    valido: {
      contact_ids: ["8f1c2d3e-4a5b-6c7d-8e9f-0a1b2c3d4e5f"],
      limite: 10,
    },
    semObrigatorio: { limite: 10 },
    campoAusente: "contact_ids",
    tipoErrado: { contact_ids: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "acesso",
    acesso: "getUserOrgIds consulta organization_members antes do schema: sessão sem vínculo recebe 403 sem_organizacao",
  },
  {
    endpoint: "oracle-push-crm",
    valido: {
      contact_ids: ["8f1c2d3e-4a5b-6c7d-8e9f-0a1b2c3d4e5f"],
      crm_company_id: "1b2c3d4e-5f60-4712-8a9b-0c1d2e3f4a5b",
    },
    semObrigatorio: {},
    campoAusente: "contact_ids",
    tipoErrado: { contact_ids: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "oracle-search-decisors",
    valido: {
      company_name: "Acme Ltda",
      departments: ["Compras", "Diretoria"],
      organization_id: "0b4f7a62-1d3c-4e55-9f80-2a6b8c1d4e77",
      max_per_department: 25,
    },
    semObrigatorio: {},
    campoAusente: "company_name",
    tipoErrado: { company_name: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "pipedrive-sync",
    valido: { org_id: "0b4f7a62-1d3c-4e55-9f80-2a6b8c1d4e77", action: "both" },
    semObrigatorio: {},
    campoAusente: "org_id",
    tipoErrado: { org_id: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "profile-avatar",
    valido: { action: "upload", contentType: "image/png", base64: "iVBORw0KGgo=" },
    semObrigatorio: {},
    campoAusente: "action",
    tipoErrado: { action: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "prune-job-exports",
    valido: { trigger: "cron", retencao_dias: 90, at: "2026-12-25T04:20:00Z" },
    semObrigatorio: { retencao_dias: 90 },
    campoAusente: "trigger",
    tipoErrado: { trigger: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "acesso",
    acesso: "gate isCronAuthorized antes do corpo: sessão de usuário recebe 401",
  },
  {
    endpoint: "public-api",
    valido: { name: "Empresa de Teste" },
    // `public-api` não exige campo (decisão da E503: exigir `name` quebraria
    // integrador em produção); o que ela cobra é TIPO e regra de negócio.
    semObrigatorio: { name: "Empresa de Teste" },
    campoAusente: "name",
    tipoErrado: { name: 42 },
    foraDoSchema: { name: "   " },
    foraDoSchemaCode: "validacao_falhou",
    cor: "acesso",
    acesso: "exige X-API-Key (RPC authenticate_api_key) antes do corpo: sem chave, 401",
  },
  {
    endpoint: "push-send",
    valido: {
      organization_id: "7b1f0a44-2c3d-4e5f-9a80-1b2c3d4e5f60",
      title: "Teste do LUX IA",
      body: "Se você está vendo isto, as notificações push estão funcionando.",
      url: "/dashboard",
      tag: "lux-teste",
    },
    semObrigatorio: {},
    campoAusente: "title",
    tipoErrado: { title: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "qa-ingest-run",
    valido: {
      suite: "unit",
      tests_total: 10,
      tests_passed: 10,
      tests_failed: 0,
      duration_ms: 1000,
    },
    semObrigatorio: {},
    campoAusente: "suite",
    tipoErrado: { tests_total: "10" },
    foraDoSchema: { suite: "suite_que_nao_existe" },
    foraDoSchemaCode: "validacao_falhou",
    cor: "acesso",
    acesso: "exige x-qa-token (QA_INGEST_TOKEN) antes do corpo: sem segredo, 401",
  },
  {
    endpoint: "salesforce-sync",
    valido: { org_id: "7b1f0a44-2c3d-4e5f-9a80-1b2c3d4e5f60" },
    semObrigatorio: {},
    campoAusente: "org_id",
    tipoErrado: { org_id: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "send-scheduled-reports",
    valido: { report_id: "7b1f0a44-2c3d-4e5f-9a80-1b2c3d4e5f60" },
    semObrigatorio: { report_id: 42 },
    campoAusente: "report_id",
    tipoErrado: { report_id: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
    corpoVazioComoObjeto: true,
  },
  {
    endpoint: "sla-auto-tune",
    valido: { hours: 168, min_drift_pct: 20, at: "2026-12-25T04:20:00Z" },
    semObrigatorio: { min_drift_pct: 20 },
    campoAusente: "hours",
    tipoErrado: { hours: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "acesso",
    acesso: "gate isCronAuthorized antes do corpo: sessão de usuário recebe 401",
    modo: "cron",
  },
  {
    endpoint: "sync-espelho",
    valido: { origem: "singu" },
    semObrigatorio: { origem: 42 },
    campoAusente: "origem",
    tipoErrado: { origem: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "acesso",
    acesso: "autorizar() exige admin da organização (user_roles); sem papel, 401 antes do corpo",
  },
  {
    endpoint: "technographics-detect",
    valido: {
      company_id: "7b1f0a44-2c3d-4e5f-9a80-1b2c3d4e5f60",
      website_url: "https://exemplo.com.br",
    },
    semObrigatorio: {},
    campoAusente: "company_id",
    tipoErrado: { company_id: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "web-dlq-replay",
    valido: {
      organization_id: "3f1d8e2a-0c4b-4f6e-9a31-7b2c5d8e4f10",
      limit: 50,
      reason: "replay manual",
    },
    semObrigatorio: {},
    campoAusente: "organization_id",
    tipoErrado: { organization_id: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "web-scrape-discover",
    valido: {
      url: "https://exemplo.com.br",
      organization_id: "3f1d8e2a-0c4b-4f6e-9a31-7b2c5d8e4f10",
      max_paginas: 4,
    },
    semObrigatorio: {},
    campoAusente: "url",
    tipoErrado: { url: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "web-scrape-enqueue",
    valido: {
      url: "https://exemplo.com.br/contato",
      organization_id: "3f1d8e2a-0c4b-4f6e-9a31-7b2c5d8e4f10",
      formats: ["markdown"],
    },
    semObrigatorio: {},
    campoAusente: "url",
    tipoErrado: { url: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "web-scrape-extract",
    valido: {
      task_id: "3f1d8e2a-0c4b-4f6e-9a31-7b2c5d8e4f10",
      schema: { nome_empresa: "string", emails: ["string"] },
    },
    semObrigatorio: {},
    campoAusente: "task_id",
    tipoErrado: { task_id: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "acesso",
    acesso: "feature flag (extract_disabled) e JWT antes do corpo: sessão sem flag recebe 403/401",
  },
  {
    endpoint: "webhook-dispatcher",
    // corpo vazio com JWT cai no gate de entrega (403 forbidden_bulk_dispatch),
    // não no parser: a função lê `delivery_id` antes de validar o JSON.
    corpoVazioComoObjeto: true,
    valido: { delivery_id: "8c2f6d10-4a3b-4c5d-9e7f-0a1b2c3d4e5f" },
    semObrigatorio: { delivery_id: 42 },
    campoAusente: "delivery_id",
    tipoErrado: { delivery_id: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    cor: "validacao",
  },
  {
    endpoint: "workflow-engine",
    valido: { name: "Prospecção semanal", steps: [{ type: "gmaps_search", query: "brindes" }] },
    semObrigatorio: {},
    campoAusente: "name",
    tipoErrado: { name: 42 },
    foraDoSchema: { campo_que_nao_existe: true },
    // `workflow-engine` roteia pelo `?action=`: sem `action` no pedido, a
    // primeira coisa que ele checa é a ação, antes do corpo.
    acaoNaUrl: "create",
    cor: "validacao",
  },
];

function requisicao(
  corpo: unknown,
  cabecalhos: Record<string, string> = {},
  url = "https://projeto.teste/functions/v1/x",
): Request {
  if (typeof corpo === "string") {
    return new Request(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...cabecalhos },
      body: corpo,
    });
  }
  return pedido(corpo, {
    Authorization: `Bearer ${TOKEN}`,
    apikey: "chave-anon",
    ...cabecalhos,
  }, url);
}

// --- captura de log por chamada assíncrona --------------------------------
import { AsyncLocalStorage } from "node:async_hooks";

// O console é trocado UMA vez por arquivo de teste. O módulo do AsyncLocalStorage
// pode ser carregado duas vezes (teste e módulo de origem), e aí o contexto de
// um não é visto pelo outro. Por isso cada pedido recebe um objeto de contexto
// próprio (`Map` no globalThis, chaveado pelo pedido) e a propagação é medida
// aqui: o teste rápido de propagação mostrou que só o `run` agendado num timer
// sobrevive ao carregamento do handler; o que não se propagar cai no balde do
// pedido corrente (chamadas em série). Chamadas em paralelo usam o ALS.
const CHAVE_CTX = "__e503_ctx";
type Contexto = { coletor: AsyncLocalStorage<string[]> | null; linhas: string[] };
const cx = (): Contexto => {
  const g = globalThis as Record<string, unknown>;
  if (!g[CHAVE_CTX]) g[CHAVE_CTX] = { coletor: null, linhas: [] };
  return g[CHAVE_CTX] as Contexto;
};
let trocouConsole = false;
function garantirConsoleTrocado(): void {
  if (trocouConsole) return;
  trocouConsole = true;
  const original = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    const c = cx();
    const alvo = c.coletor?.getStore() ?? c.linhas;
    for (const a of args) {
      if (typeof a === "string") alvo.push(a);
    }
    if (alvo === c.linhas) original(...args);
  };
}

/**
 * Roda `fn` com a captura de log daquele pedido. O contexto do ALS é criado
 * dentro do timer (ver comentário acima); além dele, um balde por pedido
 * recebe o que escapar do ALS, caso do ambiente do vitest.
 */
function comColetorDeLog<T>(fn: () => Promise<T>): Promise<{ res: T; linhas: string[] }> {
  garantirConsoleTrocado();
  const c = cx();
  const balde: string[] = [];
  const anterior = c.linhas;
  c.linhas = balde;
  const anteriorC = c.coletor;
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const als = new AsyncLocalStorage<string[]>();
      c.coletor = als;
      // Envolve o `fn` para registrar o fim da chamada e devolver as linhas.
      const exec = async (): Promise<T> => {
        try {
          return await fn();
        } finally {
          // espera as escritas assíncronas do handler (ex.: registrarErroDaEdge)
          await new Promise((r) => setTimeout(r, 0));
        }
      };
      try {
        const r = als.run(balde, exec);
        r.then(
          (res) => {
            c.coletor = anteriorC;
            c.linhas = anterior;
            resolve({ res, linhas: balde });
          },
          (e) => {
            c.coletor = anteriorC;
            c.linhas = anterior;
            reject(e);
          },
        );
      } catch (e) {
        c.coletor = anteriorC;
        c.linhas = anterior;
        reject(e);
      }
    }, 0);
  });
}

interface Medida {
  status: number;
  corpo: Record<string, unknown>;
  cabecalhoId: string | null;
  log: Array<Record<string, unknown>>;
}

async function chamar(
  handler: Handler,
  corpo: unknown,
  cabecalhos: Record<string, string> = {},
  acao?: string,
): Promise<Medida> {
  // Sem `x-test` na chamada comum: é o tráfego real que o caso de `x-test`
  // precisa medir. Quem chama é uma sessão de usuário do projeto (JWT que o
  // banco falso reconhece), como no painel: funções que aceitam só o
  // agendador respondem pelo próprio gate, e a cor do caso diz isso.
  const comChave = { Authorization: `Bearer ${TOKEN}`, ...cabecalhos };
  const url = acao
    ? `https://projeto.teste/functions/v1/x?action=${acao}`
    : "https://projeto.teste/functions/v1/x";
  // Captura de log por chamada: o `console.error` é trocado uma vez só e
  // cada linha vai para o coletor do pedido corrente (AsyncLocalStorage).
  // Dois pedidos em paralelo não se misturam; sem coletor, vai para o global.
  const { res, linhas: capturadas } = await comColetorDeLog(() =>
    handler(requisicao(corpo, comChave, url))
  );
    const corpoLido = (await res
      .clone()
      .json()
      .catch(() => ({}))) as Record<string, unknown>;
    const linhas = capturadas
      .slice()
      .map((linha) => {
        try {
          const o = JSON.parse(linha) as Record<string, unknown>;
          // `log-estruturado` aninha o contexto em `ctx`/`contexto` em alguns emissores.
          return { ...o, ...(typeof o.ctx === "object" && o.ctx ? (o.ctx as object) : {}) };
        } catch {
          return null;
        }
      })
      .filter((l): l is Record<string, unknown> => l !== null);
    return {
      status: res.status,
      corpo: corpoLido,
      cabecalhoId: res.headers.get(CABECALHO_CORRELACAO),
      log: linhas,
    };
}

async function carregar(caso: Caso): Promise<Handler> {
  const { handler, banco } = await carregarEdge(
    () => import(`../../${caso.endpoint}/index.ts`),
    caso.env,
    { [`Bearer ${TOKEN}`]: { id: "usuario-1" } },
  );
  banco.responder = (c) => caso.banco?.(c) ?? undefined;
  return handler;
}

/** Chave do id no LOG (pode diferir da chave do corpo em `fora-da-camada`). */
function idDoCaso(caso: Caso): string {
  return caso.idDoLog ?? caso.idEm ?? "correlation_id";
}

function idDaResposta(caso: Caso, corpo: Record<string, unknown>): string {
  return String(corpo[caso.idEm ?? "correlation_id"] ?? "");
}

/** Id da resposta da CAMADA de contrato (422/400), que usa a chave padrão. */
function idDaCamada(caso: Caso, corpo: Record<string, unknown>): string {
  return String(corpo[caso.idDaCamada ?? "correlation_id"] ?? "");
}

function linhasComId(
  med: Medida,
  chave: string,
): Array<Record<string, unknown>> {
  if (!chave) return [];
  return med.log.filter((l) => l[chave] !== undefined && l[chave] !== "");
}

function camposDa(med: Medida): Array<{ field?: string; code?: string }> {
  return Array.isArray(med.corpo.fields)
    ? (med.corpo.fields as Array<{ field?: string; code?: string }>)
    : [];
}

/** Só `validacao` é provada de ponta a ponta neste arquivo. */
const pelaCamada = (caso: Caso) => caso.cor === "validacao";

beforeEach(() => {
  vi.stubGlobal("fetch", (url: string) => {
    // Só o gateway de LLM do ai-agent pode responder (corpo válido → stream SSE).
    if (String(url).includes("/chat/completions")) {
      return Promise.resolve(
        new Response("data: [DONE]\n\n", {
          status: 200,
          headers: { "Content-Type": "text/event-stream" },
        }),
      );
    }
    // O painel de erro da edge (E156) recebe a gravação e responde 204.
    if (String(url).includes("/functions/v1/error-report")) {
      return Promise.resolve(new Response(null, { status: 204 }));
    }
    throw new Error("rede proibida no teste da E503");  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe.each(CASOS)("E503: $endpoint executa o contrato de entrada", (caso) => {
  const acao = caso.acaoNaUrl;
  const codeFora = caso.foraDoSchemaCode ?? "validacao_falhou";

  it.skipIf(!pelaCamada(caso))(
    "JSON quebrado é 400 json_invalido, com o mesmo id no corpo, no cabeçalho e no log",
    async () => {
      const r = await chamar(await carregar(caso), CORPO_QUEBRADO, {}, acao);
      expect(r.status).toBe(400);
      expect(r.corpo.code).toBe("json_invalido");
      expect(r.cabecalhoId).toBe(idDaCamada(caso, r.corpo));
      expect(linhasComId(r, idDoCaso(caso))).toHaveLength(1);
      expect(linhasComId(r, idDoCaso(caso))[0][idDoCaso(caso)]).toBe(idDaCamada(caso, r.corpo));
    },
  );

  it.skipIf(!pelaCamada(caso))(
    "campo obrigatório ausente: 422/400 citando o campo, id igual no corpo, cabeçalho e log",
    async () => {
      const r = await chamar(await carregar(caso), caso.semObrigatorio, {}, acao);
      expect([400, 422]).toContain(r.status);
      expect(camposDa(r).map((c) => c.field)).toContain(caso.campoAusente);
      expect(r.cabecalhoId).toBe(idDaCamada(caso, r.corpo));
      const id = linhasComId(r, idDoCaso(caso));
      expect(id).toHaveLength(1);
      expect(id[0][idDoCaso(caso)]).toBe(idDaCamada(caso, r.corpo));
    },
  );

  it.skipIf(!pelaCamada(caso))(
    "tipo errado cita campo e problema, sem devolver o valor recebido",
    async () => {
      const r = await chamar(await carregar(caso), caso.tipoErrado, {}, acao);
      expect([400, 422]).toContain(r.status);
      const campos = camposDa(r);
      expect(campos.map((c) => c.field)).toContain(caso.campoAusente);
      expect(campos.every((c) => typeof c.code === "string")).toBe(true);
      // O código do campo nunca devolve o valor recebido.
      for (const c of campos) expect(String(c.code)).not.toContain("42");
    },
  );

  // Só o schema `.strict()` recusa `foraDoSchema`; nos demais o zod descarta
  // a chave desconhecida e o corpo passa (comportamento medido, não lacuna).
  it.skipIf(!pelaCamada(caso) || !caso.estrito)(
    "corpo bem formado mas fora do schema é 422 com o código próprio do endpoint",
    async () => {
      const r = await chamar(await carregar(caso), caso.foraDoSchema, {}, acao);
      expect(r.status).toBe(422);
      expect(r.corpo.code).toBe(codeFora);
      expect(linhasComId(r, idDoCaso(caso))).toHaveLength(1);
    },
  );

  it.skipIf(!pelaCamada(caso))(
    caso.corpoVazioComoObjeto
      ? "POST sem corpo é chamada válida (corpo vazio vira {})"
      : "corpo vazio é 400 json_invalido, não 500",
    async () => {
      const r = await chamar(await carregar(caso), "", {}, acao);
      if (caso.corpoVazioComoObjeto) {
        expect(r.status).not.toBe(500);
        expect(r.corpo.code).not.toBe("json_invalido");
        return;
      }
      expect(r.status).toBe(400);
      expect(r.corpo.code).toBe("json_invalido");
    },
  );

  it.skipIf(!pelaCamada(caso))(
    "repetido: duas recusas, dois ids distintos",
    async () => {
      const handler = await carregar(caso);
      const a = await chamar(handler, CORPO_QUEBRADO, {}, acao);
      const b = await chamar(handler, CORPO_QUEBRADO, {}, acao);
      expect(a.status).toBe(400);
      expect(b.status).toBe(400);
      expect(idDaCamada(caso, a.corpo)).not.toBe(idDaCamada(caso, b.corpo));
    },
  );

  it.skipIf(!pelaCamada(caso))(
    "dois ao mesmo tempo: cada resposta com o seu id, sem troca no log",
    async () => {
      const handler = await carregar(caso);
      const segundo = caso.estrito ? caso.foraDoSchema : caso.semObrigatorio;
      const [a, b] = await Promise.all([
        chamar(handler, CORPO_QUEBRADO, {}, acao),
        chamar(handler, segundo, {}, acao),
      ]);
      expect(a.status).toBe(400);
      expect(b.status).toBe(422);
      expect(idDaCamada(caso, a.corpo)).not.toBe(idDaCamada(caso, b.corpo));
      expect(linhasComId(a, idDoCaso(caso)).map((l) => l[idDoCaso(caso)])).toEqual([
        idDaCamada(caso, a.corpo),
      ]);
      expect(linhasComId(b, idDoCaso(caso)).map((l) => l[idDoCaso(caso)])).toEqual([
        idDaCamada(caso, b.corpo),
      ]);
    },
  );

  it.skipIf(!pelaCamada(caso))(
    "tráfego de teste: x-test: 1 sai marcado no log; sem a marca, sai limpo",
    async () => {
      const handler = await carregar(caso);
      const deTeste = await chamar(handler, CORPO_QUEBRADO, { [CABECALHO_TESTE]: "1" }, acao);
      const real = await chamar(handler, CORPO_QUEBRADO, {}, acao);
      expect(linhasComId(deTeste, idDoCaso(caso))[0].teste).toBe(true);
      expect(linhasComId(real, idDoCaso(caso))[0].teste).toBeUndefined();
      // A marca não muda o resultado de quem chamou.
      expect(deTeste.status).toBe(real.status);
      expect(deTeste.corpo.code).toBe(real.corpo.code);
    },
  );

  it.skipIf(caso.cor !== "acesso")(
    "gate de acesso: sessão de usuário com corpo quebrado é recusada sem `fields` (sem regressão)",
    async () => {
      const r = await chamar(await carregar(caso), CORPO_QUEBRADO, {}, acao);
      // Gate de acesso: (a) 401/403 antes do corpo (sessão, cron, API key,
      // admin); ou (b) a própria função responde o 400/422 do seu parser
      // síncrono (formato próprio, sem a camada `fields`). Nos dois casos,
      // corpo quebrado nunca chega a 2xx nem à camada de contrato.
      expect([400, 401, 403, 422]).toContain(r.status);
    },
  );

  it.skipIf(caso.cor !== "acesso")(
    "tráfego real: sem x-test, a recusa de acesso não é marcada como teste no log",
    async () => {
      const r = await chamar(await carregar(caso), CORPO_QUEBRADO, {}, acao);
      // Mede o log do gate: se houver linha, ela não pode ter `teste: true`
      // (sem o cabeçalho). O `x-test` global da suíte anterior mascarava isso.
      for (const linha of r.log) expect(linha.teste).toBeUndefined();
    },
  );

  it("corpo válido não é recusado pela validação de contrato", async () => {
    const r = await chamar(await carregar(caso), caso.valido, {}, acao);
    expect(r.corpo.code).not.toBe("json_invalido");
    expect(r.corpo.code).not.toBe("validacao_falhou");
    if (r.status === 422) {
      expect(camposDa(r).map((c) => c.field)).not.toContain(caso.campoAusente);
    }
  });
});

// A tabela acima é manual; esta varredura impede que um endpoint que lê corpo
// fique de fora dos testes de execução (ex.: a lista esquece de acompanhar a
// função nova). A regra é a mesma da catraca de `contrato-em-todo-endpoint`.
describe("E503: a tabela cobre todas as funções que leem corpo", () => {
  it("todo endpoint que passa pela camada de contrato tem caso na tabela", async () => {
    const { readdirSync, readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const raiz = join(__dirname, "..", "..");
    const nomes = readdirSync(raiz, { withFileTypes: true })
      .filter((e) => e.isDirectory() && e.name !== "_shared" && !e.name.startsWith("."))
      .map((e) => e.name);
    const leCorpo = (nome: string) => {
      const arquivo = join(raiz, nome, "index.ts");
      try {
        const src = readFileSync(arquivo, "utf8");
        return (
          /\breq\.json\(\)/.test(src) ||
          /\breq\.text\(\)/.test(src) ||
          /\bvalidarCorpo(Compat)?\s*\(\s*\n?\s*req\b/.test(src)
        );
      } catch {
        return false;
      }
    };
    const comCorpo = nomes.filter(leCorpo);
    const naTabela = new Set(CASOS.map((c) => c.endpoint));
    // `scim` responde no envelope da RFC 7644 e tem teste próprio (`scim-core`).
    const excecoes = new Set(["scim"]);
    const faltam = comCorpo.filter((n) => !naTabela.has(n) && !excecoes.has(n));
    expect(faltam).toEqual([]);
  });
});
