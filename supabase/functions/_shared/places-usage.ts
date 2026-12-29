/**
 * Contabilidade de uso da Places API (New).
 *
 * `places_api_usage` so era alimentada pela edge `gmaps-places-search`, que
 * nunca teve chamador. O caminho que de fato consome a Places API e o fallback
 * de raspagem (`_shared/places-fallback.ts`, usado por `gmaps-proxy`,
 * `scrape-queue-worker` e `workflow-engine`) — e ele nao registrava nada, entao
 * `PlacesApiUsageCard` mostrava zero para sempre.
 *
 * O registro e sempre otimo-esforco: falhar a contabilidade nunca pode derrubar
 * a extracao de empresas, que e o que o cliente esta esperando.
 */

export type TierPlaces = "essentials" | "pro" | "enterprise";

import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

export interface ParametrosUsoPlaces {
  organizationId: string | null | undefined;
  /** Requisicoes cobradas, nao resultados retornados. */
  chamadas?: number;
  /** `pro` porque o field mask inclui rating, telefone e site. */
  tier?: TierPlaces;
}

export async function registrarUsoPlaces(
  cliente: SupabaseClient,
  { organizationId, chamadas = 1, tier = "pro" }: ParametrosUsoPlaces,
): Promise<boolean> {
  if (!organizationId || !Number.isFinite(chamadas) || chamadas <= 0) return false;

  try {
    const { error } = await cliente.rpc("record_places_api_call", {
      _organization_id: organizationId,
      _tier: tier,
      _calls: Math.trunc(chamadas),
    });
    if (error) {
      console.warn(JSON.stringify({
        level: "warn",
        msg: "places_usage_record_failed",
        error: error.message,
      }));
      return false;
    }
    return true;
  } catch (err) {
    console.warn(JSON.stringify({
      level: "warn",
      msg: "places_usage_record_failed",
      error: (err as Error).message,
    }));
    return false;
  }
}

/**
 * Callback pronto para o 5o argumento de `fetchPlacesResults`: cada keyword
 * consultada com sucesso vale uma requisicao cobrada.
 */
export function criadorDeRegistroDeUso(
  cliente: SupabaseClient,
  organizationId: string | null | undefined,
  tier: TierPlaces = "pro",
): () => Promise<void> {
  return async () => {
    await registrarUsoPlaces(cliente, { organizationId, chamadas: 1, tier });
  };
}