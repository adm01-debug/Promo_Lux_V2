import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { toast } from "sonner";
import { formatPushResumo } from "./oracleV2Helpers";

// ============================================================================
// Oracle v2 — hooks para as edges oracle-* (busca + enriquecimento)
// Toda a automação roda dentro do LUX, sem gastar crédito Lusha pago.
// Cookies vêm do vault self-hosted (mesma fonte do n8n).
// ============================================================================

export interface OracleServiceReport {
  servico: "lusha" | "leadcontact" | "linkedin";
  present: boolean;
  ready: boolean;
  health_status: string | null;
  expires_in_minutes: number | null;
  updated_minutes_ago: number | null;
  error: string | null;
}

export interface OraclePreflightResponse {
  /** true quando os serviços bloqueantes (lusha + leadcontact) estão prontos. */
  ok: boolean;
  /** true somente quando TODOS os serviços, inclusive o opcional linkedin, estão prontos. */
  all_ready?: boolean;
  services: OracleServiceReport[];
  correlation_id: string;
  duration_ms: number;
}


export function useOraclePreflight() {
  const { activeOrgId } = useActiveOrganization();
  return useQuery<OraclePreflightResponse>({
    queryKey: ["oracle", "preflight", activeOrgId],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke<OraclePreflightResponse>(
        "oracle-cookies-preflight",
        { method: "GET" },
      );
      if (error) throw error;
      return data!;
    },
    staleTime: 60_000,
    refetchInterval: 5 * 60_000,
    retry: 1,
  });
}

export interface SearchDecisorsInput {
  company_name: string;
  departments: string[];
  organization_id: string;
  company_id?: string;
  max_per_department?: number;
  bitrix_company_id?: string;
  bitrix_user_id?: string;
}


/** Resultado do fallback Apollo (só roda quando a Lusha zera um departamento). */
export interface ApolloFallbackReport {
  attempted: boolean;
  departments: string[];
  found: number;
  /** consultas servidas pelo cache — crédito Apollo economizado */
  cache_hits?: number;
  /** chamadas efetivamente enviadas ao Apollo */
  api_calls?: number;
  /** consultas barradas por cota/cooldown */
  throttled?: number;
  skipped_reason?: string;
}


export interface SearchDecisorsResponse {
  session_id: string;
  company: { id: string | number; name: string };
  total_found: number;
  inserted: number;
  duplicates: number;
  errors: Array<{ department: string; error: string }>;
  departments_mapped: string[];
  departments_not_found: string[];
  correlation_id: string;
  warning?: string;
  apollo_fallback?: ApolloFallbackReport;
  /** Telemetria da deduplicação por identidade (domínio + nome normalizado). */
  dedup?: {
    collected: number;
    unique: number;
    /** mesma pessoa vinda de Lusha e Apollo, fundida antes de gravar */
    cross_source_merged: number;
    already_in_db: number;
    match_domain: string | null;
  };
}



export function useOracleSearchDecisors() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: SearchDecisorsInput): Promise<SearchDecisorsResponse> => {
      const { data, error } = await supabase.functions.invoke<SearchDecisorsResponse>(
        "oracle-search-decisors",
        { body: input },
      );
      if (error) throw error;
      return data!;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["oracle", "contacts"] });
      qc.invalidateQueries({ queryKey: ["lusha", "contacts"] });
      qc.invalidateQueries({ queryKey: ["lusha", "sessions"] });

      if (data.warning === "company_not_found") {
        toast.warning("Empresa não encontrada na Lusha.");
      } else {
        toast.success(
          `${data.inserted} decisor(es) encontrado(s)${data.duplicates > 0 ? ` (+${data.duplicates} duplicados)` : ""}.`,
        );
        const ap = data.apollo_fallback;
        if (ap?.attempted && ap.found > 0) {
          toast.info(
            `${ap.found} decisor(es) vieram do Apollo (${ap.departments.join(", ")}) — a Lusha não retornou nada nesses departamentos.`,
          );
        }

      }
    },
    onError: (err: Error) => {
      // HTTP 429 do rate-limit por organização vem com Retry-After em segundos.
      const msg = err.message ?? "";
      const rlMatch = msg.match(/retry.?after[^\d]*(\d+)/i);
      if (msg.includes("429") || /rate.?limit/i.test(msg) || rlMatch) {
        const secs = rlMatch ? parseInt(rlMatch[1], 10) : 60;
        const mins = Math.max(1, Math.ceil(secs / 60));
        toast.error(`Limite de buscas atingido. Tente novamente em ~${mins} min.`);
        return;
      }
      toast.error(`Busca de decisores falhou: ${msg}`);
    },
  });
}

export interface EnrichContactInput {
  contact_ids: string[];
}

export interface EnrichResultItem {
  contact_id: string;
  status: "enriched" | "not_found" | "error_auth" | "error_rate_limit" | "error_other" | "skipped";
  email?: string | null;
  phone?: string | null;
  error?: string;
}

export interface EnrichContactResponse {
  results: EnrichResultItem[];
  summary: {
    enriched: number;
    not_found: number;
    error_auth: number;
    error_rate_limit: number;
    error_other: number;
    skipped: number;
  };
  skipped: string[];
  correlation_id: string;
}

export function useOracleEnrichContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: EnrichContactInput): Promise<EnrichContactResponse> => {
      const { data, error } = await supabase.functions.invoke<EnrichContactResponse>(
        "oracle-enrich-contact",
        { body: input },
      );
      if (error) throw error;
      return data!;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["oracle", "contacts"] });
      qc.invalidateQueries({ queryKey: ["lusha", "contacts"] });

      const { enriched, not_found, error_auth, error_rate_limit, error_other } = data.summary;
      if (error_auth > 0) {
        toast.error("Cookie LeadContact expirou. Renove no vault.");
      } else if (error_rate_limit > 0) {
        toast.warning(`Rate limit atingido. ${enriched} enriquecidos, ${error_rate_limit} pendentes.`);
      } else {
        toast.success(
          `${enriched} enriquecido(s)${not_found > 0 ? `, ${not_found} sem dado` : ""}${error_other > 0 ? `, ${error_other} erro(s)` : ""}.`,
        );
      }
    },
    onError: (err: Error) => toast.error(`Enriquecimento falhou: ${err.message}`),
  });
}

export interface PushBitrixInput {
  contact_ids: string[];
  bitrix_company_id?: string;
  bitrix_assigned_by_id?: number;
}

export interface PushBitrixResultItem {
  contact_id: string;
  status: "sent_to_bitrix" | "bitrix_duplicate" | "error_bitrix" | "skipped";
  bitrix_contact_id?: string | null;
  bitrix_card_id?: string | null;
  matched_by?: string;
  error?: string;
}

export interface PushBitrixResponse {
  results: PushBitrixResultItem[];
  summary: {
    sent: number;
    duplicates: number;
    errors: number;
    sem_dado: number;
    skipped: number;
  };
  skipped: string[];
  correlation_id: string;
}

export function useOraclePushBitrix() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: PushBitrixInput): Promise<PushBitrixResponse> => {
      const { data, error } = await supabase.functions.invoke<PushBitrixResponse>(
        "oracle-push-bitrix",
        { body: input },
      );
      if (error) throw error;
      return data!;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["oracle", "contacts"] });
      qc.invalidateQueries({ queryKey: ["lusha", "contacts"] });
      const { tone, mensagem } = formatPushResumo(data);
      if (tone === "error") toast.error(mensagem);
      else if (tone === "warning") toast.warning(mensagem);
      else toast.success(mensagem);
    },
    onError: (err: Error) => {
      const msg = err.message ?? "";
      if (/bitrix_not_configured/i.test(msg)) {
        toast.error("Bitrix não configurado (secret BITRIX_WEBHOOK_BASE ausente).");
        return;
      }
      if (/bitrix_open/i.test(msg)) {
        toast.error("Bitrix indisponível — circuit breaker aberto. Tente em 1 min.");
        return;
      }
      if (msg.includes("429") || /rate.?limit/i.test(msg)) {
        toast.error("Limite de envios ao Bitrix atingido. Tente mais tarde.");
        return;
      }
      toast.error(`Envio ao Bitrix falhou: ${msg}`);
    },
  });
}

// ============================================================================
// Pull do Bitrix — o sentido inverso do push acima.
// Traz de volta o que a equipe mudou no CRM (estagio do card, nome do
// contato). Pareia por `bitrix_contact_id`/`bitrix_card_id`: sem id gravado
// pelo push nao ha pull, entao nunca cria nem duplica registro.
// ============================================================================

export interface PullBitrixInput {
  contact_ids?: string[];
  /** Quantos contatos conferir, do mais antigo conferido para o mais novo. */
  limite?: number;
}

export interface PullBitrixResponse {
  ok: boolean;
  correlation_id: string;
  conferidos: number;
  mudancas: number;
  estagio?: number;
  nome?: number;
  missing: number;
  errors: string[];
}

export function formatPullResumo(data: PullBitrixResponse): {
  tone: "success" | "warning" | "error";
  mensagem: string;
} {
  const falhas = data.errors?.length ?? 0;
  const sumidos = data.missing ?? 0;
  const mudancas = data.mudancas ?? 0;

  if (data.conferidos === 0) {
    return {
      tone: "warning",
      mensagem: "Nenhum contato enviado ao Bitrix para conferir ainda.",
    };
  }
  if (falhas > 0) {
    return {
      tone: "error",
      mensagem: `${data.conferidos} conferido(s), ${falhas} com erro: ${data.errors[0]}`,
    };
  }
  if (sumidos > 0) {
    return {
      tone: "warning",
      mensagem: `${mudancas} mudança(s) aplicada(s); ${sumidos} card(s) sumiram do CRM — nada foi apagado, precisa de decisão.`,
    };
  }
  return {
    tone: "success",
    mensagem:
      mudancas === 0
        ? `${data.conferidos} contato(s) conferido(s): nada mudou no CRM.`
        : `${mudancas} mudança(s) trazida(s) do CRM em ${data.conferidos} contato(s).`,
  };
}

export function useBitrixPull() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: PullBitrixInput = {}): Promise<PullBitrixResponse> => {
      const { data, error } = await supabase.functions.invoke<PullBitrixResponse>(
        "bitrix-pull",
        { body: input },
      );
      if (error) throw error;
      return data!;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["oracle", "contacts"] });
      qc.invalidateQueries({ queryKey: ["lusha", "contacts"] });
      const { tone, mensagem } = formatPullResumo(data);
      if (tone === "error") toast.error(mensagem);
      else if (tone === "warning") toast.warning(mensagem);
      else toast.success(mensagem);
    },
    onError: (err: Error) => {
      const msg = err.message ?? "";
      if (/bitrix_not_configured/i.test(msg)) {
        toast.error("Bitrix não configurado (secret BITRIX_WEBHOOK_BASE ausente).");
        return;
      }
      if (/bitrix_open/i.test(msg)) {
        toast.error("Bitrix indisponível — circuit breaker aberto. Tente em 1 min.");
        return;
      }
      if (msg.includes("429") || /rate.?limit/i.test(msg)) {
        toast.error("Limite de conferências no Bitrix atingido. Tente mais tarde.");
        return;
      }
      toast.error(`Conferência no Bitrix falhou: ${msg}`);
    },
  });
}

// ============================================================================
// Funil proprio (substitui o Bitrix24)
// Mesmo formato de resposta do push antigo, para o painel nao precisar de dois
// caminhos. Ver supabase/functions/oracle-push-crm/index.ts.
// ============================================================================

export interface PushCrmInput {
  contact_ids: string[];
  /** Empresa do app a vincular; vazio = casa pelo dominio do e-mail. */
  crm_company_id?: string;
  /** Responsavel no app (hoje so informativo). */
  crm_owner_id?: string;
}

export interface PushCrmResultItem {
  contact_id: string;
  status: "sent_to_crm" | "crm_duplicate" | "error_crm";
  crm_contact_id?: string | null;
  crm_card_id?: string | null;
  matched_by?: string;
  error?: string;
}

export interface PushCrmResponse {
  results: PushCrmResultItem[];
  summary: { sent: number; duplicates: number; errors: number; sem_dado: number };
  correlation_id: string;
}

export function useOraclePushCrm() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: PushCrmInput): Promise<PushCrmResponse> => {
      const { data, error } = await supabase.functions.invoke<PushCrmResponse>(
        "oracle-push-crm",
        { body: input },
      );
      if (error) throw error;
      return data!;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["oracle", "contacts"] });
      qc.invalidateQueries({ queryKey: ["lusha", "contacts"] });
      qc.invalidateQueries({ queryKey: ["deals"] });
      qc.invalidateQueries({ queryKey: ["stakeholders"] });
      const { sent, duplicates, errors, sem_dado } = data.summary;
      const partes: string[] = [];
      if (sent > 0) partes.push(`${sent} no funil`);
      if (duplicates > 0) partes.push(`${duplicates} j? existia(m)`);
      if (sem_dado > 0) partes.push(`${sem_dado} sem e-mail/telefone`);
      if (errors > 0) partes.push(`${errors} com erro`);
      const resumo = partes.join(", ") || "nada a enviar";
      if (errors > 0 && sent === 0) toast.error(`Envio ao funil falhou: ${resumo}.`);
      else if (errors > 0) toast.warning(`Funil: ${resumo}.`);
      else toast.success(`Funil: ${resumo}.`);
    },
    onError: (err: Error) => {
      const msg = err.message ?? "";
      if (/sem_organizacao/i.test(msg)) {
        toast.error("Sua conta n?o est? ligada a uma organiza??o.");
        return;
      }
      if (/contatos_invalidos/i.test(msg)) {
        toast.error("Recarregue a p?gina: algum contato j? foi enviado ou n?o est? enriquecido.");
        return;
      }
      toast.error(`Envio ao funil falhou: ${msg}`);
    },
  });
}

export interface PullCrmResultItem {
  contact_id: string;
  status: "updated" | "unchanged" | "missing" | "not_linked" | "error";
  mudancas?: Record<string, { de: unknown; para: unknown }>;
  error?: string;
}

export interface PullCrmResponse {
  results: PullCrmResultItem[];
  summary: { updated: number; unchanged: number; missing: number; not_linked: number; errors: number };
}

export function useCrmPull() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { contact_ids: string[]; limite?: number }): Promise<PullCrmResponse> => {
      const { data, error } = await supabase.functions.invoke<PullCrmResponse>(
        "oracle-pull-crm",
        { body: input },
      );
      if (error) throw error;
      return data!;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["oracle", "contacts"] });
      const { updated, unchanged, missing, errors } = data.summary;
      const partes: string[] = [];
      if (updated > 0) partes.push(`${updated} atualizado(s)`);
      if (unchanged > 0) partes.push(`${unchanged} sem mudan?a`);
      if (missing > 0) partes.push(`${missing} removido(s) do funil`);
      if (errors > 0) partes.push(`${errors} com erro`);
      const resumo = partes.join(", ") || "nada a conferir";
      if (errors > 0 && updated === 0) toast.error(`Confer?ncia do funil falhou: ${resumo}.`);
      else toast.success(`Confer?ncia do funil: ${resumo}.`);
    },
    onError: (err: Error) => toast.error(`Confer?ncia do funil falhou: ${err.message}`),
  });
}