// ============================================================================
// _shared/scrape-results-save.ts
//
// Grava o resultado de uma raspagem do Google Maps: upsert em `companies` e
// uma linha crua por resultado em `scrape_results`.
//
// Antes este laco vivia so dentro de `gmaps-proxy` (action=sync-results). Quando
// o provedor externo cai e a Places API assume (`scrape-queue-worker` ->
// `completeWithPlacesFallback`), o job era marcado como concluido com
// `results_count` preenchido e NENHUMA empresa gravada: o usuario via "20
// resultados" no job e a lista de empresas vazia, sem erro nenhum.
//
// Por isso a gravacao vive aqui, e os dois caminhos usam exatamente o mesmo
// codigo.
// ============================================================================
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { mapGmapsRow, type RawGmapsRow } from "./gmaps-mapper.ts";
import { upsertCompanies, type UpsertStrategy } from "./companies-upsert.ts";
import {
  calculateIPCScore,
  type IPCHittingCriteria,
} from "./domain/ipc/scoring.ts";

/**
 * Criteria lidos de `ipc_config.criteria`. Etapa 093: a coluna guarda a lista
 * de criterios que a tela grava, ou o objeto legado `{ sectors, locations }`.
 * O calculo normaliza os dois formatos; este tipo reflete a coluna.
 */
export type IPCCriteriaEntrada =
  | IPCHittingCriteria
  | Array<{ id?: string; value?: unknown; weight?: number }>
  | null;

export interface SaveScrapeResultsOptions {
  organizationId: string;
  /** Autor das empresas/resultados (`null` quando a tarefa nao tem usuario). */
  userId: string | null;
  /**
   * Job dono dos resultados. Sem ele as empresas sao gravadas mas nenhuma
   * linha entra em `scrape_results` (a coluna `job_id` e NOT NULL).
   */
  jobId?: string | null;
  rows: RawGmapsRow[];
  /** Valor gravado em `companies.source`. Default `gmaps`. */
  source?: string;
  /**
   * Criteria de `ipc_config`. Etapa 093: `criteria` chega como lista de
   * criterios (formato da tela) ou como objeto legado
   * `{ sectors, locations }`; o calculo normaliza antes de usar.
   */
  ipcCriteria?: IPCCriteriaEntrada;
  /** Chamado a cada linha recusada pelo banco (para o log do chamador). */
  onRowError?: (error: { message: string }, name: string) => void;
}

export interface SaveScrapeResultsOutcome {
  /** Empresas efetivamente gravadas. */
  saved: number;
  /** Linhas recusadas pelo banco. */
  failed: number;
  /** Chave de conflito usada no ultimo upsert bem-sucedido. */
  strategy: UpsertStrategy | null;
}

/**
 * Le a configuracao de IPC ativa que vale para a gravacao.
 *
 * Etapa 115 (G28-1, G29-3): o escopo correto e a ORGANIZACAO, nao a pessoa. A
 * empresa raspada e gravada com `organization_id`, e o banco garante no maximo
 * um perfil ativo por organizacao (indice `ipc_config_um_ativo_por_org`,
 * `20261202064000_ipc_config_unico_ativo.sql`). Ler por `user_id` pontuava com
 * o criterio de quem apertou o botao e guardava na conta da organizacao --
 * dois criterios diferentes para a mesma carteira.
 *
 * `userId` continua sendo o caminho de reserva para o chamador que ainda nao
 * tem a organizacao em maos.
 */
export async function loadIpcCriteria(
  supabase: SupabaseClient,
  userId: string | null,
  organizationId?: string | null,
): Promise<IPCCriteriaEntrada | undefined> {
  if (!organizationId && !userId) return undefined;
  const base = supabase.from("ipc_config").select("*").eq("is_active", true);
  const escopada = organizationId
    ? base.eq("organization_id", organizationId)
    : base.eq("user_id", userId as string);
  const { data } = await escopada.limit(1).maybeSingle();
  return (data?.criteria ?? undefined) as IPCCriteriaEntrada | undefined;
}

/**
 * Grava `rows` e devolve a contagem. Nao lanca por linha recusada: o chamador
 * decide o que fazer quando `saved` fica em 0 (job sem resultado de verdade).
 */
/**
 * Item 45 do mapa de reverificacao: `company_reviews` nao tinha escritor.
 *
 * A tela `CompanyReviewsList` (dentro de `CompanyDetailModal`) sempre mostrou
 * "Nenhuma avaliacao individual coletada", porque nenhum caminho do sistema
 * gravava a tabela. A linha crua do Google Maps -- que ja vai inteira para
 * `scrape_results.raw_data` -- traz as avaliacoes quando a raspagem foi pedida
 * com reviews extras; as duas grafias usadas pelos provedores sao `reviews` e
 * `user_reviews`.
 *
 * Aqui so normalizamos o que existe; nada e inventado. Avaliacao sem nota e
 * sem texto e descartada, e a chave externa (`review_id`/`reviewId`/`id`) e o
 * que garante idempotencia no upsert.
 */
export interface ReviewRow {
  organization_id: string;
  company_id: string;
  external_id: string;
  author_name: string | null;
  author_avatar: string | null;
  rating: number | null;
  comment: string | null;
  owner_response: string | null;
  reviewed_at: string | null;
  raw_data: unknown;
}

const texto = (v: unknown): string | null => {
  if (v === undefined || v === null) return null;
  const s = String(v).trim();
  return s === "" ? null : s;
};

const numero = (v: unknown): number | null => {
  // Nota ausente nao pode virar 0: `Number("")` e `Number(null)` dao 0 e a
  // avaliacao seria gravada com uma estrela falsa.
  if (v === undefined || v === null) return null;
  const s = String(v).trim().replace(",", ".");
  if (s === "") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};

const dataIso = (v: unknown): string | null => {
  if (v === undefined || v === null || v === "") return null;
  if (typeof v === "number") {
    // Provedores mandam tanto segundos quanto milissegundos.
    const ms = v < 1e12 ? v * 1000 : v;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  const d = new Date(String(v));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

export function extrairReviews(
  rawRow: RawGmapsRow,
  companyId: string,
  organizationId: string,
): ReviewRow[] {
  const lista = rawRow.reviews ?? rawRow.user_reviews;
  if (!Array.isArray(lista)) return [];

  const saida: ReviewRow[] = [];
  for (const item of lista as unknown[]) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    const nota = numero(r.rating ?? r.stars ?? r.rating_score);
    const comentario = texto(r.text ?? r.review_text ?? r.comment ?? r.snippet);
    if (nota === null && comentario === null) continue;

    const externalId = texto(r.review_id) ?? texto(r.reviewId) ?? texto(r.id);
    // Sem chave externa nao ha como atualizar a mesma avaliacao depois: o
    // indice unico parcial `(company_id, external_id)` nao cobriria a linha e
    // cada sincronizacao duplicaria a lista.
    if (!externalId) continue;

    const autor = (r.author ?? r.user ?? r.reviewer) as
      Record<string, unknown> | string | undefined;
    const autorObj = autor && typeof autor === "object" ? autor : null;
    const resposta = (r.response ?? r.owner_response ?? r.ownerResponse) as
      Record<string, unknown> | string | undefined;

    saida.push({
      organization_id: organizationId,
      company_id: companyId,
      external_id: externalId,
      author_name: autorObj
        ? (texto(autorObj.name) ??
          texto(autorObj.title) ??
          texto(autorObj.username))
        : texto(autor),
      author_avatar: autorObj
        ? (texto(autorObj.thumbnail) ??
          texto(autorObj.avatar) ??
          texto(autorObj.image))
        : null,
      rating: nota,
      comment: comentario,
      owner_response:
        typeof resposta === "string"
          ? texto(resposta)
          : (texto(resposta?.text) ?? texto(resposta?.snippet)),
      reviewed_at: dataIso(
        r.review_date ??
          r.review_datetime_utc ??
          r.published_at ??
          r.date ??
          r.time,
      ),
      raw_data: item,
    });
  }
  return saida;
}

export async function saveScrapeResults(
  supabase: SupabaseClient,
  options: SaveScrapeResultsOptions,
): Promise<SaveScrapeResultsOutcome> {
  const { organizationId, userId, jobId = null, rows, ipcCriteria } = options;
  const source = options.source ?? "gmaps";
  let saved = 0;
  let failed = 0;
  let strategy: UpsertStrategy | null = null;

  for (const rawRow of rows ?? []) {
    const mapped = mapGmapsRow(rawRow);
    const ipcScore = calculateIPCScore(
      {
        category: mapped.sector,
        address: mapped.location,
        email: mapped.email,
        phone: mapped.phone,
        website: mapped.website,
        rating: mapped.rating ?? undefined,
      },
      ipcCriteria,
    );

    // G9: deduplicacao por place_id quando disponivel (o Google garante
    // unicidade global); senao cai no par legado (org, name, source). A escolha
    // da chave e o fallback vivem em upsertCompanies: o schema de producao pode
    // estar com indice unico PARCIAL, que o PostgREST recusa em ON CONFLICT
    // (42P10) e fazia o lote inteiro ser descartado.
    //
    // organization_id vem do job (nao do DEFAULT da coluna): o client
    // service_role nao repassa Authorization, entao auth.uid() e NULL.
    const payload = {
      user_id: userId,
      organization_id: organizationId,
      name: mapped.name,
      sector: mapped.sector,
      location: mapped.location,
      website: mapped.website,
      phone: mapped.phone,
      email: mapped.email,
      source,
      ipc_score: ipcScore,
      enriched: !!(mapped.email || mapped.phone),
      raw_data: rawRow,
      latitude: mapped.latitude,
      longitude: mapped.longitude,
      place_id: mapped.place_id,
      cid: mapped.cid,
      plus_code: mapped.plus_code,
      google_maps_url: mapped.google_maps_url,
      street_view_url: mapped.street_view_url,
      rating: mapped.rating,
      review_count: mapped.review_count,
      price_range: mapped.price_range,
      business_status: mapped.business_status,
      thumbnail_url: mapped.thumbnail_url,
      images: mapped.images,
      open_hours: mapped.open_hours,
      popular_times: mapped.popular_times,
      timezone: mapped.timezone,
      descriptions: mapped.descriptions,
      owner_claimed: mapped.owner_claimed,
      reservations_url: mapped.reservations_url,
      order_online_url: mapped.order_online_url,
      menu_url: mapped.menu_url,
    };

    const {
      data: upserted,
      error,
      strategy: usedStrategy,
    } = await upsertCompanies<{ id: string }>(supabase, payload, {
      hasPlaceId: !!mapped.place_id,
    });

    if (error) {
      failed++;
      options.onRowError?.(error, mapped.name);
      continue;
    }

    strategy = usedStrategy;
    const company = upserted[0];
    if (!company) continue;

    saved++;
    if (jobId) {
      await supabase.from("scrape_results").insert({
        user_id: userId,
        organization_id: organizationId,
        job_id: jobId,
        company_id: company.id,
        raw_data: rawRow,
        processed: true,
      });
    }

    // Item 45: as reviews da mesma linha crua vao para `company_reviews`, com
    // upsert pela chave externa (indice `company_reviews_ext_uk`).
    const reviews = extrairReviews(rawRow, company.id, organizationId);
    if (reviews.length) {
      const { error: reviewError } = await supabase
        .from("company_reviews")
        .upsert(reviews, { onConflict: "company_id,external_id" });
      if (reviewError) {
        // Falha de review nunca derruba a gravacao da empresa.
        options.onRowError?.(reviewError, mapped.name);
      }
    }
  }

  return { saved, failed, strategy };
}
