// Teste de contrato de CADA endpoint, pela mesma bateria.
//
// O pedido era "nenhum endpoint sem validação" e "casos para campos ausentes,
// tipos incorretos e valores vazios, verificando que as respostas permaneçam
// consistentes". Um arquivo de teste por endpoint daria 50 arquivos com o mesmo
// corpo copiado — e a primeira divergência passaria batida. Aqui cada endpoint
// é uma LINHA da tabela `CASOS`, e a bateria é escrita uma vez:
//
//   1. o payload válido passa (se não passar, o schema está apertado demais e
//      o endpoint quebra em produção);
//   2. cada campo obrigatório, removido, dá 422 com `campo_obrigatorio`;
//   3. cada campo listado em `tipos`, com o tipo errado, dá `tipo_invalido`;
//   4. cada campo listado em `vazios` dá `valor_vazio`;
//   5. a resposta tem sempre as mesmas 4 chaves, status 422 e correlação no
//      cabeçalho — é o que "respostas consistentes" quer dizer.
//
// Os schemas importam zod por URL (`https://esm.sh/zod@3.23.8`), que o vitest
// resolve para `zod/v3` pelo alias em `vitest.config.ts`.
import { describe, expect, it } from "vitest";

import {
  camposDoSchema,
  CODIGO_VALIDACAO,
  type ErroDeCampo,
  respostaDeValidacao,
  type SchemaComSafeParse,
  STATUS_VALIDACAO,
} from "../contrato.ts";

import { BodySchema } from "../../email-writer-bulk/schema.ts";
import { CorpoAutoTune } from "../../sla-auto-tune/schema.ts";
import { CorpoBiEmbed } from "../../bi-embed/schema.ts";
import { CorpoBusca } from "../../lusha-search/schema.ts";
import { CorpoCalendarSync } from "../../calendar-sync/schema.ts";
import { CorpoCallbackOAuth } from "../../email-oauth-callback/schema.ts";
import { CorpoCnpjEnrich } from "../../cnpj-enrich/schema.ts";
import { CorpoColetaDeNoticias } from "../../news-signals-collect/schema.ts";
import { CorpoConsultaMcp } from "../../mcp-query/schema.ts";
import { CorpoConversationIntel } from "../../conversation-intel/schema.ts";
import { CorpoConviteOrg } from "../../campaign-dispatch/schema.ts";
import { CorpoCriarJob } from "../../gmaps-proxy/schema.ts";
import { CorpoDecisores } from "../../lusha-decision-makers/schema.ts";
import { CorpoDisparoAgendado } from "../../send-scheduled-reports/schema.ts";
import { CorpoDisparoWebhook } from "../../webhook-dispatcher/schema.ts";
import { EVENTOS_DE_WORKFLOW } from "../../workflow-engine/eventos.ts";
import {
  CorpoExclusao,
  CorpoRetryStep,
  CreateWorkflowSchema,
  EmitirEventoSchema,
  RunWorkflowSchema,
  ToggleStatusSchema,
  UpdateScheduleSchema,
  UpdateTriggersSchema,
} from "../../workflow-engine/schema.ts";
import { CorpoDlqReplay } from "../../web-dlq-replay/schema.ts";
import { CorpoEnfileirarDestinatarios } from "../../campaign-enqueue-recipients/schema.ts";
import { CorpoEnfileirarInstagram } from "../../instagram-enqueue/schema.ts";
import { CorpoEnriquecerContato } from "../../oracle-enrich-contact/schema.ts";
import { CorpoEnvioPush } from "../../push-send/schema.ts";
import { CorpoExportarJob } from "../../export-scrape-job/schema.ts";
import { CorpoHubspotSync } from "../../hubspot-sync/schema.ts";
import { CorpoLeadScore } from "../../lead-score-ai/schema.ts";
import { CorpoOAuthConnect } from "../../email-oauth-connect/schema.ts";
import { CorpoOAuthDisconnect } from "../../email-oauth-disconnect/schema.ts";
import { CorpoPollReplies } from "../../email-poll-replies/schema.ts";
import { CorpoRateLimit } from "../../auth-rate-limit/schema.ts";
import { CorpoReplayDlq } from "../../instagram-dlq-replay/schema.ts";
import { CorpoRevelacao } from "../../lusha-reveal/schema.ts";
import { CorpoRunner } from "../../audit-stream-runner/schema.ts";
import { CorpoSalesforceSync } from "../../salesforce-sync/schema.ts";
import { CorpoSchema } from "../../message-send/schema.ts";
import { CorpoScrapeDiscover } from "../../web-scrape-discover/schema.ts";
import { CorpoScrapeEnqueue } from "../../web-scrape-enqueue/schema.ts";
import { CorpoScrapeExtract } from "../../web-scrape-extract/schema.ts";
import { CorpoSyncEspelho } from "../../sync-espelho/schema.ts";
import { CorpoTechnographics } from "../../technographics-detect/schema.ts";
import { DeliverabilitySchema } from "../../deliverability-check/schema.ts";
import { EmailVerifySchema } from "../../email-verify/schema.ts";
import { EntradaAvatar } from "../../profile-avatar/schema.ts";
import { EntradaBuscaDecisores } from "../../oracle-search-decisors/schema.ts";
import { EntradaPipedriveSync } from "../../pipedrive-sync/schema.ts";
import { EntradaPrune } from "../../prune-job-exports/schema.ts";
import { EntradaPullCrm } from "../../oracle-pull-crm/schema.ts";
import { EntradaPushCrm } from "../../oracle-push-crm/schema.ts";
import { MessageSchema } from "../../ai-agent/schema.ts";

interface CasoDeEndpoint {
  /** Nome da pasta em `supabase/functions/`. */
  endpoint: string;
  /** `unknown` basta: a bateria só olha `safeParse` e os campos que falharam. */
  schema: SchemaComSafeParse<unknown>;
  /** Payload que o chamador real manda hoje. */
  valido: Record<string, unknown>;
  /** Campos sem os quais o endpoint não funciona. */
  obrigatorios: string[];
  /** Campo -> valor de tipo errado. */
  tipos?: Record<string, unknown>;
  /** Campo -> valor vazio (string em branco, lista vazia). */
  vazios?: Record<string, unknown>;
}

/** Primeiro evento da lista real; o enum muda com o tempo. */
const EVENTO_DE_TESTE = EVENTOS_DE_WORKFLOW[0];

export const CASOS: CasoDeEndpoint[] = [
  {
    endpoint: "ai-agent",
    schema: MessageSchema,
    valido: {
      message: "Quantas empresas estao no ICP agora?",
      organization_id: "9b8a7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d",
    },
    obrigatorios: ["message"],
    tipos: {
      message: 42,
      organization_id: 7,
    },
    vazios: {
      message: "",
      organization_id: "",
    },
  },
  {
    endpoint: "audit-stream-runner",
    schema: CorpoRunner,
    valido: {
      stream_id: "5a4b3c2d-1e0f-4a9b-8c7d-6e5f4a3b2c1d",
      dry_run: false,
    },
    obrigatorios: [],
    tipos: {
      stream_id: 42,
      dry_run: "sim",
    },
    vazios: {
      stream_id: "",
    },
  },
  {
    endpoint: "auth-rate-limit",
    schema: CorpoRateLimit,
    valido: {
      identifier: "pessoa@exemplo.com",
      purpose: "login",
    },
    obrigatorios: ["identifier"],
    tipos: {
      identifier: 42,
      purpose: 1,
    },
    vazios: {
      identifier: "   ",
    },
  },
  {
    endpoint: "bi-embed",
    schema: CorpoBiEmbed,
    valido: {
      relatorio: "summary",
    },
    obrigatorios: [],
    tipos: {
      relatorio: 42,
    },
  },
  {
    endpoint: "calendar-sync",
    schema: CorpoCalendarSync,
    valido: {
      action: "both",
      task_id: "0f1d6e3a-55a7-4c1a-9a1a-6b7d2f0a9c31",
    },
    obrigatorios: [],
    tipos: {
      action: "xyz",
      task_id: 42,
      organization_id: 7,
      limit: "50",
    },
    vazios: {
      task_id: "   ",
      organization_id: "  ",
    },
  },
  {
    endpoint: "campaign-dispatch",
    schema: CorpoConviteOrg,
    valido: {
      action: "invite-org",
      invite_token: "9f2c1d7e4b6a8c0d",
      email: "novo.membro@empresa.com.br",
      invite_url: "https://promo-lux-v2.vercel.app/invite/9f2c1d7e4b6a8c0d",
    },
    obrigatorios: ["invite_token", "email", "invite_url"],
    tipos: {
      invite_token: 42,
      email: 7,
      invite_url: true,
    },
    vazios: {
      invite_token: "   ",
    },
  },
  {
    endpoint: "campaign-enqueue-recipients",
    schema: CorpoEnfileirarDestinatarios,
    valido: {
      campaign_id: "3b9f1c2d-4e5a-4f60-8a71-2c3d4e5f6a7b",
    },
    obrigatorios: ["campaign_id"],
    tipos: {
      campaign_id: 42,
    },
    vazios: {
      campaign_id: "",
    },
  },
  {
    endpoint: "cnpj-enrich",
    schema: CorpoCnpjEnrich,
    valido: {
      cnpj: "11222333000181",
    },
    obrigatorios: ["cnpj"],
    tipos: {
      cnpj: 42,
    },
  },
  {
    endpoint: "conversation-intel",
    schema: CorpoConversationIntel,
    valido: {
      deal_id: "7c2a9b84-1f3d-4e52-9a6b-0d8e7f6a5b43",
      text: "Cliente pediu proposta revisada ate sexta.",
      text_type: "call",
    },
    obrigatorios: ["deal_id"],
    tipos: {
      deal_id: 42,
      text: 7,
      text_type: 9,
      audio_base64: 1,
      audio_mime: 2,
    },
    vazios: {
      deal_id: "   ",
    },
  },
  {
    endpoint: "deliverability-check",
    schema: DeliverabilitySchema,
    valido: {
      domain: "promolux.com.br",
    },
    obrigatorios: ["domain"],
    tipos: {
      domain: 42,
      dkim_selector: 7,
    },
  },
  {
    endpoint: "email-oauth-callback",
    schema: CorpoCallbackOAuth,
    valido: {
      code: "4/0AY0e-g7xyz",
      redirect_uri: "https://promo-lux-v2.vercel.app/settings/email/callback",
      provider: "gmail",
      state:
        "11111111-1111-4111-8111-111111111111.user.22222222-2222-4222-8222-222222222222.abc123nonce",
    },
    obrigatorios: ["code", "redirect_uri", "provider", "state"],
    tipos: {
      code: 42,
      redirect_uri: true,
      provider: 7,
      state: ["a"],
    },
    vazios: {
      code: "",
      redirect_uri: "",
      provider: "",
      state: "",
    },
  },
  {
    endpoint: "email-oauth-connect",
    schema: CorpoOAuthConnect,
    valido: {
      provider: "gmail",
      redirect_uri: "https://promo-lux-v2.vercel.app/integracoes",
      scope_type: "user",
    },
    obrigatorios: ["provider", "redirect_uri"],
    tipos: {
      provider: "yahoo",
      redirect_uri: 42,
      scope_type: "equipe",
      organization_id: 7,
      dry_run: "sim",
    },
    vazios: {
      redirect_uri: "",
      organization_id: "",
    },
  },
  {
    endpoint: "email-oauth-disconnect",
    schema: CorpoOAuthDisconnect,
    valido: {
      account_id: "6b1f2f3e-7c4a-4a1b-9d2e-5f8c0a1b2c3d",
      revoke: true,
    },
    obrigatorios: ["account_id"],
    tipos: {
      account_id: 42,
      revoke: "sim",
    },
    vazios: {
      account_id: "",
    },
  },
  {
    endpoint: "email-poll-replies",
    schema: CorpoPollReplies,
    valido: {
      account_id: "6b1f2f3e-7c4a-4a1b-9d2e-5f8c0a1b2c3d",
      force_retry: true,
    },
    obrigatorios: [],
    tipos: {
      account_id: 42,
      scope_type: "equipe",
      force_retry: "sim",
    },
    vazios: {
      account_id: "",
    },
  },
  {
    endpoint: "email-verify",
    schema: EmailVerifySchema,
    valido: {
      email: "contato@promolux.com.br",
      check_mx: true,
      check_smtp: false,
    },
    obrigatorios: [],
    tipos: {
      email: 42,
      check_mx: "sim",
      check_smtp: 1,
      contact_id: 7,
      organization_id: 7,
      permutar: "nao",
    },
  },
  {
    endpoint: "email-writer-bulk",
    schema: BodySchema,
    valido: {
      campaign_id: "6b1f2f3e-7c4a-4a1b-9d2e-5f8c0a1b2c3d",
      tone: "consultivo",
      instructions: "Foque em prazo de entrega.",
      limit: 10,
    },
    obrigatorios: [],
    tipos: {
      campaign_id: 42,
      company_ids: "x",
      recipient_ids: 7,
      template_id: 9,
      tone: "epico",
      instructions: 5,
      limit: "10",
      dry_run: "sim",
    },
    vazios: {
      recipient_ids: [],
    },
  },
  {
    // `job_id` e `export_id` são alternativos (refine no schema): a falha sai
    // como `valor_invalido` no `job_id`, não como campo obrigatório ausente.
    endpoint: "export-scrape-job",
    schema: CorpoExportarJob,
    valido: {
      job_id: "4e7a1f2c-8b3d-4a5e-9c1f-2d3e4a5b6c7d",
      status: "all",
    },
    obrigatorios: [],
    tipos: {
      job_id: 42,
      status: 7,
      export_id: true,
    },
    vazios: {
      job_id: "   ",
    },
  },
  {
    endpoint: "gmaps-proxy",
    schema: CorpoCriarJob,
    valido: {
      name: "Padarias SP",
      config: {
        keywords: ["padaria sao paulo"],
      },
    },
    obrigatorios: ["name", "config", "config.keywords"],
    tipos: {
      name: 42,
      config: "x",
      auto_sync: "sim",
    },
    vazios: {
      name: "",
    },
  },
  {
    endpoint: "hubspot-sync",
    schema: CorpoHubspotSync,
    valido: {
      org_id: "9b1c2d3e-4f5a-4b6c-8d9e-0f1a2b3c4d5e",
      company_id: "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
    },
    obrigatorios: ["org_id"],
    tipos: {
      org_id: 42,
      company_id: {},
      action: 1,
    },
    vazios: {
      org_id: "   ",
      company_id: "  ",
    },
  },
  {
    endpoint: "instagram-dlq-replay",
    schema: CorpoReplayDlq,
    valido: {
      organization_id: "9b1c2d3e-4f5a-4b6c-8d9e-0f1a2b3c4d5e",
      limit: 50,
    },
    obrigatorios: ["organization_id"],
    tipos: {
      organization_id: 42,
      limit: "50",
      dlq_ids: "x",
      reason: 7,
    },
    vazios: {
      organization_id: "",
      reason: "",
    },
  },
  {
    endpoint: "instagram-enqueue",
    schema: CorpoEnfileirarInstagram,
    valido: {
      target_type: "profile",
      target_value: "natura",
      params: {
        limit: 200,
      },
    },
    obrigatorios: ["target_type", "target_value"],
    tipos: {
      target_type: 1,
      target_value: 42,
      organization_id: 7,
      params: "x",
    },
    vazios: {
      target_value: "   ",
      target_type: "",
    },
  },
  {
    endpoint: "lead-score-ai",
    schema: CorpoLeadScore,
    valido: {
      stakeholder_id: "7c8d9e0f-1a2b-4c3d-8e4f-5a6b7c8d9e0f",
    },
    obrigatorios: ["stakeholder_id"],
    tipos: {
      stakeholder_id: 42,
    },
    vazios: {
      stakeholder_id: "   ",
    },
  },
  {
    endpoint: "lusha-decision-makers",
    schema: CorpoDecisores,
    valido: {
      domains: ["natura.com.br"],
      company_linkedin_url: null,
    },
    obrigatorios: ["domains"],
    tipos: {
      domains: "natura.com.br",
      cache_ttl_hours: "24",
      force_refresh: "true",
      bitrix_card_id: 42,
      company_linkedin_url: 42,
      organization_id: 42,
    },
    vazios: {
      domains: ["   "],
      organization_id: "   ",
    },
  },
  {
    endpoint: "lusha-reveal",
    schema: CorpoRevelacao,
    valido: {
      requestId: "req-abc-1",
      contactIds: ["ct-1"],
      revealEmails: true,
      revealPhones: false,
    },
    obrigatorios: ["requestId", "contactIds"],
    tipos: {
      requestId: 42,
      contactIds: "ct-1",
      revealEmails: "false",
      revealPhones: 1,
      metadata: "bitrix",
    },
    vazios: {
      requestId: "",
      contactIds: [],
    },
  },
  {
    endpoint: "lusha-search",
    schema: CorpoBusca,
    valido: {
      company_name: "ACME",
      departments: ["vendas"],
      session_size: 20,
    },
    obrigatorios: ["company_name", "departments"],
    tipos: {
      company_name: 42,
      departments: "vendas",
      company_id: 42,
      organization_id: 42,
      bitrix_card_id: 42,
      bitrix_user_id: 42,
      session_size: "20",
    },
    vazios: {
      company_name: "",
      departments: [],
    },
  },
  {
    endpoint: "mcp-query",
    schema: CorpoConsultaMcp,
    valido: {
      sql: "SELECT 1",
      limit: 100,
    },
    obrigatorios: [],
    tipos: {
      sql: 42,
      sql_b64: 42,
      limit: "100",
      admin: "storage/v1/bucket",
    },
  },
  {
    endpoint: "message-send",
    schema: CorpoSchema,
    valido: {
      channel_id: "3f1a2b4c-5d6e-4f70-8a91-b2c3d4e5f607",
      to: "+5511999998888",
      body: "Olá, seu pedido saiu para entrega.",
    },
    obrigatorios: ["channel_id", "body"],
    tipos: {
      channel_id: 42,
      to: 5511999998888,
      body: {
        texto: "oi",
      },
      dedupe_key: 1,
      campaign_id: true,
      recipient_id: [],
    },
    vazios: {
      channel_id: "",
      body: "",
      to: "",
    },
  },
  {
    endpoint: "news-signals-collect",
    schema: CorpoColetaDeNoticias,
    valido: {
      company_id: "7b2a0e6c-9c11-4f0a-8e3d-5a6b7c8d9e01",
    },
    obrigatorios: [],
    tipos: {
      company_id: 123,
      organization_id: 123,
      limite: "5",
    },
    vazios: {
      company_id: "   ",
      organization_id: "   ",
    },
  },
  {
    endpoint: "oracle-enrich-contact",
    schema: CorpoEnriquecerContato,
    valido: {
      contact_ids: ["0f8c1a4e-5b2d-4c3a-9e7f-1a2b3c4d5e6f"],
    },
    obrigatorios: ["contact_ids"],
    tipos: {
      contact_ids: "0f8c1a4e-5b2d-4c3a-9e7f-1a2b3c4d5e6f",
    },
    vazios: {
      contact_ids: [],
    },
  },
  {
    endpoint: "oracle-pull-crm",
    schema: EntradaPullCrm,
    valido: {
      contact_ids: ["8f1c2d3e-4a5b-6c7d-8e9f-0a1b2c3d4e5f"],
      limite: 10,
    },
    obrigatorios: [],
    tipos: {
      contact_ids: "x",
      limite: "10",
    },
    vazios: {
      contact_ids: [""],
    },
  },
  {
    endpoint: "oracle-push-crm",
    schema: EntradaPushCrm,
    valido: {
      contact_ids: ["8f1c2d3e-4a5b-6c7d-8e9f-0a1b2c3d4e5f"],
      crm_company_id: "1b2c3d4e-5f60-4712-8a9b-0c1d2e3f4a5b",
    },
    obrigatorios: ["contact_ids"],
    tipos: {
      contact_ids: [42],
      crm_company_id: 7,
    },
    vazios: {
      contact_ids: [],
    },
  },
  {
    endpoint: "oracle-search-decisors",
    schema: EntradaBuscaDecisores,
    valido: {
      company_name: "Acme Ltda",
      departments: ["Compras", "Diretoria"],
      organization_id: "0b4f7a62-1d3c-4e55-9f80-2a6b8c1d4e77",
      max_per_department: 25,
    },
    obrigatorios: ["company_name", "departments", "organization_id"],
    tipos: {
      company_name: 42,
      departments: "Compras",
      organization_id: 42,
      company_id: 42,
      session_id: 42,
      max_per_department: "25",
      bitrix_company_id: 42,
      bitrix_user_id: 42,
    },
    vazios: {
      company_name: "",
      departments: [],
    },
  },
  {
    endpoint: "pipedrive-sync",
    schema: EntradaPipedriveSync,
    valido: {
      org_id: "0b4f7a62-1d3c-4e55-9f80-2a6b8c1d4e77",
      action: "both",
    },
    obrigatorios: ["org_id"],
    tipos: {
      org_id: 42,
      company_id: 7,
      action: "sync",
    },
    vazios: {
      org_id: "",
      company_id: "",
    },
  },
  {
    endpoint: "profile-avatar",
    schema: EntradaAvatar,
    valido: {
      action: "upload",
      contentType: "image/png",
      base64: "iVBORw0KGgo=",
    },
    obrigatorios: ["action", "contentType", "base64"],
    tipos: {
      action: 42,
      contentType: "image/gif",
      base64: 42,
    },
    vazios: {
      base64: "",
    },
  },
  {
    endpoint: "prune-job-exports",
    schema: EntradaPrune,
    valido: {
      trigger: "cron",
      retencao_dias: 90,
      at: "2026-12-25T04:20:00Z",
    },
    obrigatorios: [],
    tipos: {
      retencao_dias: "90",
      dry_run: "true",
    },
  },
  {
    endpoint: "push-send",
    schema: CorpoEnvioPush,
    valido: {
      organization_id: "7b1f0a44-2c3d-4e5f-9a80-1b2c3d4e5f60",
      title: "Teste do LUX IA",
      body: "Se você está vendo isto, as notificações push estão funcionando.",
      url: "/dashboard",
      tag: "lux-teste",
    },
    obrigatorios: ["title", "body"],
    tipos: {
      title: 42,
      body: true,
      organization_id: 7,
      user_ids: "abc",
      url: 1,
      tag: [],
    },
    vazios: {
      title: "   ",
      body: "   ",
      organization_id: " ",
      url: "",
      tag: "",
    },
  },
  {
    endpoint: "salesforce-sync",
    schema: CorpoSalesforceSync,
    valido: {
      org_id: "7b1f0a44-2c3d-4e5f-9a80-1b2c3d4e5f60",
    },
    obrigatorios: ["org_id"],
    tipos: {
      org_id: 42,
      company_id: {},
      action: 1,
    },
    vazios: {
      org_id: "   ",
      company_id: "  ",
    },
  },
  {
    endpoint: "send-scheduled-reports",
    schema: CorpoDisparoAgendado,
    valido: {
      report_id: "7b1f0a44-2c3d-4e5f-9a80-1b2c3d4e5f60",
    },
    obrigatorios: [],
    tipos: {
      report_id: 42,
    },
    vazios: {
      report_id: "   ",
    },
  },
  {
    endpoint: "sla-auto-tune",
    schema: CorpoAutoTune,
    valido: {
      hours: 168,
      min_drift_pct: 20,
      at: "2026-12-25T04:20:00Z",
    },
    obrigatorios: [],
    tipos: {
      hours: "168",
      min_drift_pct: null,
      blocked_threshold: "3",
    },
  },
  {
    endpoint: "sync-espelho",
    schema: CorpoSyncEspelho,
    valido: {
      origem: "singu",
    },
    obrigatorios: [],
    tipos: {
      origem: 42,
    },
  },
  {
    endpoint: "technographics-detect",
    schema: CorpoTechnographics,
    valido: {
      company_id: "7b1f0a44-2c3d-4e5f-9a80-1b2c3d4e5f60",
      website_url: "https://exemplo.com.br",
    },
    obrigatorios: ["company_id"],
    tipos: {
      company_id: 42,
      website_url: 1,
      organization_id: [],
    },
    vazios: {
      company_id: "   ",
      website_url: "  ",
      organization_id: " ",
    },
  },
  {
    endpoint: "web-dlq-replay",
    schema: CorpoDlqReplay,
    valido: {
      organization_id: "3f1d8e2a-0c4b-4f6e-9a31-7b2c5d8e4f10",
      limit: 50,
      reason: "replay manual",
    },
    obrigatorios: ["organization_id"],
    tipos: {
      organization_id: 42,
      dlq_ids: "abc",
      limit: "50",
      reason: 7,
    },
    vazios: {
      organization_id: "",
      reason: "",
    },
  },
  {
    endpoint: "web-scrape-discover",
    schema: CorpoScrapeDiscover,
    valido: {
      url: "https://exemplo.com.br",
      organization_id: "3f1d8e2a-0c4b-4f6e-9a31-7b2c5d8e4f10",
      max_paginas: 4,
    },
    obrigatorios: ["url"],
    tipos: {
      url: 42,
      max_paginas: "4",
      organization_id: 7,
      dry_run: "true",
    },
    vazios: {
      url: "",
      organization_id: "",
    },
  },
  {
    endpoint: "web-scrape-enqueue",
    schema: CorpoScrapeEnqueue,
    valido: {
      url: "https://exemplo.com.br/contato",
      organization_id: "3f1d8e2a-0c4b-4f6e-9a31-7b2c5d8e4f10",
      formats: ["markdown"],
    },
    obrigatorios: ["url"],
    tipos: {
      url: 42,
      formats: "markdown",
      extract_schema: "{}",
      wait_for_ms: "0",
      max_bytes: "2048",
      priority: "1",
      sla_seconds: "60",
      organization_id: 7,
    },
    vazios: {
      url: "",
      formats: [],
      organization_id: "",
    },
  },
  {
    endpoint: "web-scrape-extract",
    schema: CorpoScrapeExtract,
    valido: {
      task_id: "3f1d8e2a-0c4b-4f6e-9a31-7b2c5d8e4f10",
      schema: {
        nome_empresa: "string",
        emails: ["string"],
      },
    },
    obrigatorios: ["task_id", "schema"],
    tipos: {
      task_id: 42,
      schema: "{}",
      instruction: 7,
    },
    vazios: {
      task_id: "",
      instruction: "",
    },
  },
  {
    endpoint: "webhook-dispatcher",
    schema: CorpoDisparoWebhook,
    valido: {
      delivery_id: "8c2f6d10-4a3b-4c5d-9e7f-0a1b2c3d4e5f",
    },
    obrigatorios: [],
    tipos: {
      delivery_id: 42,
    },
    vazios: {
      delivery_id: "",
    },
  },
  // `workflow-engine` é o único endpoint com mais de um corpo: a forma vem de
  // `?action=`, então cada ação entra como uma linha.
  {
    endpoint: "workflow-engine?action=create",
    schema: CreateWorkflowSchema,
    valido: {
      name: "Prospecção semanal",
      steps: [{ type: "gmaps_search", query: "brindes" }],
    },
    obrigatorios: ["name", "steps"],
    tipos: { name: 42, steps: "gmaps_search", config: "vazio", description: 7 },
    vazios: { name: "", steps: [] },
  },
  {
    endpoint: "workflow-engine?action=run",
    schema: RunWorkflowSchema,
    valido: { workflow_id: "6b1f2c3d-4e5a-4f60-8a71-2c3d4e5f6a7b" },
    obrigatorios: ["workflow_id"],
    tipos: { workflow_id: 42, recalculate: "true" },
    vazios: { workflow_id: "" },
  },
  {
    endpoint: "workflow-engine?action=toggle-status",
    schema: ToggleStatusSchema,
    valido: {
      workflow_id: "6b1f2c3d-4e5a-4f60-8a71-2c3d4e5f6a7b",
      new_status: "paused",
    },
    obrigatorios: ["workflow_id", "new_status"],
    tipos: { new_status: "arquivado", workflow_id: true },
    vazios: { new_status: "" },
  },
  {
    endpoint: "workflow-engine?action=update-schedule",
    schema: UpdateScheduleSchema,
    valido: {
      workflow_id: "6b1f2c3d-4e5a-4f60-8a71-2c3d4e5f6a7b",
      schedule_minutes: 360,
    },
    obrigatorios: ["workflow_id", "schedule_minutes"],
    tipos: { schedule_minutes: "360", workflow_id: 42 },
  },
  {
    endpoint: "workflow-engine?action=update-triggers",
    schema: UpdateTriggersSchema,
    valido: {
      workflow_id: "6b1f2c3d-4e5a-4f60-8a71-2c3d4e5f6a7b",
      triggers: [],
    },
    obrigatorios: ["workflow_id", "triggers"],
    tipos: { triggers: "empresa_criada", workflow_id: 42 },
  },
  {
    endpoint: "workflow-engine?action=emitir-evento",
    schema: EmitirEventoSchema,
    valido: { event: EVENTO_DE_TESTE },
    obrigatorios: ["event"],
    tipos: {
      event: "evento_que_nao_existe",
      organization_id: 42,
      contexto: "x",
    },
    vazios: { event: "" },
  },
  {
    endpoint: "workflow-engine?action=retry-step",
    schema: CorpoRetryStep,
    valido: { step_id: "step-3" },
    obrigatorios: ["step_id"],
    tipos: { step_id: 3 },
    vazios: { step_id: "   " },
  },
  {
    endpoint: "workflow-engine?action=delete",
    schema: CorpoExclusao,
    valido: { workflow_id: "6b1f2c3d-4e5a-4f60-8a71-2c3d4e5f6a7b" },
    obrigatorios: ["workflow_id"],
    tipos: { workflow_id: 42 },
    vazios: { workflow_id: "" },
  },
];

/** Remove o campo, aceitando caminho com ponto (`config.keywords`). */
function semCampo(
  payload: Record<string, unknown>,
  campo: string,
): Record<string, unknown> {
  const partes = campo.split(".");
  const copia: Record<string, unknown> = { ...payload };
  let alvo = copia;
  for (const parte of partes.slice(0, -1)) {
    const atual = alvo[parte];
    if (!atual || typeof atual !== "object") return copia;
    alvo[parte] = { ...(atual as Record<string, unknown>) };
    alvo = alvo[parte] as Record<string, unknown>;
  }
  delete alvo[partes[partes.length - 1]];
  return copia;
}

/** Substitui o campo, aceitando caminho com ponto. */
function comCampo(
  payload: Record<string, unknown>,
  campo: string,
  valor: unknown,
): Record<string, unknown> {
  const partes = campo.split(".");
  const copia: Record<string, unknown> = { ...payload };
  let alvo = copia;
  for (const parte of partes.slice(0, -1)) {
    const atual = alvo[parte];
    alvo[parte] =
      atual && typeof atual === "object"
        ? { ...(atual as Record<string, unknown>) }
        : {};
    alvo = alvo[parte] as Record<string, unknown>;
  }
  alvo[partes[partes.length - 1]] = valor;
  return copia;
}

/**
 * Códigos aceitáveis para valor vazio. Varia com o campo e está certo que
 * varie: `""` num uuid é `formato_invalido`, num enum é `valor_nao_aceito`, num
 * texto com mínimo 3 é `fora_do_intervalo`. O que NÃO pode acontecer é vazio
 * virar `campo_obrigatorio` (o cliente mandou o campo) ou `campo_desconhecido`,
 * nem passar.
 */
const CODIGOS_DE_VAZIO = [
  "valor_vazio",
  "formato_invalido",
  "valor_nao_aceito",
  "fora_do_intervalo",
  "valor_invalido",
  "tipo_invalido",
];

/** Um payload que com certeza reprova, para conferir a FORMA da resposta. */
function payloadQueReprova(caso: CasoDeEndpoint): Record<string, unknown> {
  const vazio = Object.entries(caso.vazios ?? {})[0];
  if (vazio) return comCampo(caso.valido, vazio[0], vazio[1]);
  const tipo = Object.entries(caso.tipos ?? {})[0];
  if (tipo) return comCampo(caso.valido, tipo[0], tipo[1]);
  if (caso.obrigatorios.length) {
    return semCampo(caso.valido, caso.obrigatorios[0]);
  }
  // Endpoint sem campo obrigatório e sem caso declarado: um campo conhecido
  // com tipo errado ainda tem de reprovar.
  const chave = Object.keys(caso.valido)[0];
  return comCampo(caso.valido, chave, Symbol.iterator);
}

/**
 * O campo reportado pode ser o caminho dentro dele: `contact_ids` com um item
 * vazio falha em `contact_ids[0]`, e `config` com chave ruim em
 * `config.keywords`. Para a bateria, todos contam como o mesmo campo.
 */
function achaCampo(campos: ErroDeCampo[], campo: string) {
  return campos.find(
    (c) =>
      c.field === campo ||
      c.field.startsWith(`${campo}.`) ||
      c.field.startsWith(`${campo}[`),
  );
}

function falhas(
  caso: CasoDeEndpoint,
  payload: Record<string, unknown>,
): ErroDeCampo[] {
  const r = caso.schema.safeParse(payload);
  expect(r.success, `esperava falha de validação em ${caso.endpoint}`).toBe(
    false,
  );
  return camposDoSchema(r.error, payload);
}

describe("contrato de entrada dos endpoints", () => {
  it("a tabela cobre endpoints distintos", () => {
    const nomes = CASOS.map((c) => c.endpoint);
    expect(new Set(nomes).size).toBe(nomes.length);
  });

  describe.each(CASOS.map((c) => [c.endpoint, c] as const))(
    "%s",
    (_nome, caso) => {
      it("aceita o payload que o chamador real manda", () => {
        const r = caso.schema.safeParse(caso.valido);
        expect(
          r.success,
          `payload válido recusado: ${JSON.stringify(r.error?.issues ?? [])}`,
        ).toBe(true);
      });

      it("recusa campo obrigatório ausente com campo_obrigatorio", () => {
        for (const campo of caso.obrigatorios) {
          const campos = falhas(caso, semCampo(caso.valido, campo));
          expect(
            achaCampo(campos, campo),
            `${caso.endpoint}: ${campo} ausente não virou erro desse campo`,
          ).toMatchObject({ field: campo, code: "campo_obrigatorio" });
        }
      });

      it("recusa tipo incorreto", () => {
        for (const [campo, valor] of Object.entries(caso.tipos ?? {})) {
          const campos = falhas(caso, comCampo(caso.valido, campo, valor));
          const achado = achaCampo(campos, campo);
          expect(
            achado,
            `${caso.endpoint}: ${campo} com tipo errado não virou erro`,
          ).toBeDefined();
          expect([
            "tipo_invalido",
            "valor_nao_aceito",
            "formato_invalido",
          ]).toContain(achado?.code);
        }
      });

      it("recusa valor vazio, sem chamar de campo ausente", () => {
        for (const [campo, valor] of Object.entries(caso.vazios ?? {})) {
          const campos = falhas(caso, comCampo(caso.valido, campo, valor));
          const achado = achaCampo(campos, campo);
          expect(
            achado,
            `${caso.endpoint}: ${campo} vazio não virou erro desse campo`,
          ).toBeDefined();
          expect(CODIGOS_DE_VAZIO).toContain(achado?.code);
        }
      });

      it("responde sempre no mesmo formato", async () => {
        const campos = falhas(caso, payloadQueReprova(caso));
        const resposta = respostaDeValidacao({
          fields: campos,
          escopo: caso.endpoint,
        });

        expect(resposta.status).toBe(STATUS_VALIDACAO);
        const corpo = await resposta.json();
        expect(Object.keys(corpo).sort()).toEqual([
          "code",
          "correlation_id",
          "error",
          "fields",
        ]);
        expect(corpo.code).toBe(CODIGO_VALIDACAO);
        expect(resposta.headers.get("x-correlation-id")).toBe(
          corpo.correlation_id,
        );
        for (const item of corpo.fields as ErroDeCampo[]) {
          expect(Object.keys(item).sort()).toEqual([
            "code",
            "field",
            "message",
          ]);
          expect(typeof item.message).toBe("string");
          expect(item.message.length).toBeGreaterThan(0);
        }
      });
    },
  );
});
