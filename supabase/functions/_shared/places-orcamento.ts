/**
 * E063 / O23-teto-places: teto único do Google Maps (Places API New) para os
 * caminhos pagos.
 *
 * A contingência de raspagem consulta a Places API em cinco pontos (gmaps-proxy
 * criação e releitura, scrape-queue-worker e os dois do workflow-engine) sem
 * teto próprio. O contador já existe: `check_org_function_rate_limit` conta por
 * (função, organização, hora) e é o mesmo que o interruptor "Places API (New)"
 * usa em `gmaps-proxy` (`functionName: "gmaps-places-search"`,
 * `LIMITE_PLACES_DIRETO_POR_HORA = 240`).
 *
 * `podeConsultarPlaces` é a função única que confere esse teto ANTES de chamar
 * `fetchPlacesResults`: incrementa o contador e devolve `null` quando a consulta
 * pode seguir, ou a decisão de recusa (com `retryAfter`) quando estourou ou o
 * contador está indisponível. `fetchPlacesComTeto` embute a checagem e só chama
 * `fetchPlacesResults` se a consulta foi liberada.
 *
 * Não bloqueia a raspagem feita pelo robô próprio (scraper externo), que não
 * tem custo: só a contingência paga passa por aqui.
 */

import {
  checkFunctionRateLimit,
  type FunctionRateLimitDecision,
  type RpcCapableClient,
} from "./org-function-rate-limit.ts";
import { fetchPlacesResults } from "./places-fallback.ts";
import type { RawGmapsRow } from "./gmaps-mapper.ts";

/** Mesmo teto da Places API direta no gmaps-proxy (`LIMITE_PLACES_DIRETO_POR_HORA`). */
export const LIMITE_CONSULTAS_PLACES_POR_HORA = 240;

/** Chave do contador: a mesma que o interruptor "Places API (New)" usa. */
export const FUNCAO_CONTADOR_PLACES = "gmaps-places-search";

export interface ConsultaPlacesInput {
  organizationId?: string | null;
  userId?: string | null;
}

/**
 * Confere o teto do Google Maps antes da consulta paga.
 * Devolve `null` quando pode consultar; a decisão de recusa quando não pode.
 */
export async function podeConsultarPlaces(
  supabase: RpcCapableClient,
  { organizationId, userId }: ConsultaPlacesInput,
): Promise<FunctionRateLimitDecision | null> {
  return checkFunctionRateLimit(supabase, {
    functionName: FUNCAO_CONTADOR_PLACES,
    organizationId: organizationId ?? null,
    userId: userId ?? null,
    limitPerHour: LIMITE_CONSULTAS_PLACES_POR_HORA,
  });
}

export interface ConsultaPlacesResultado {
  /** Linhas no formato de `mapGmapsRow`, ou null quando não consultou/falhou. */
  linhas: RawGmapsRow[] | null;
  /** Motivo da recusa quando o teto estourou (ou indisponibilidade). */
  recusado: FunctionRateLimitDecision | null;
}

/**
 * Confere o teto e só então chama `fetchPlacesResults`.
 * Devolve `recusado` preenchido (e `linhas: null`) quando a consulta paga não
 * foi liberada — o chamador usa a decisão para marcar falha, reagendar ou
 * registrar no passo.
 */
export async function fetchPlacesComTeto(
  supabase: RpcCapableClient,
  input: ConsultaPlacesInput & {
    keywords: string[];
    maxResults?: number;
    lang?: string;
    region?: string;
    onConsulta?: (keyword: string) => void | Promise<void>;
  },
): Promise<ConsultaPlacesResultado> {
  const recusa = await podeConsultarPlaces(supabase, input);
  if (recusa) return { linhas: null, recusado: recusa };
  const linhas = await fetchPlacesResults(
    input.keywords,
    input.maxResults ?? 20,
    input.lang ?? "pt-BR",
    input.region ?? "br",
    input.onConsulta,
  );
  return { linhas, recusado: null };
}
