/**
 * Geocodificador do servidor (Nominatim) compartilhado pelo gmaps-proxy e pelo
 * motor de automacao. Extraido de `gmaps-proxy/index.ts` na etapa E043 para
 * que a automacao resolva `config.location` sem mandar coordenada 0,0.
 */
import { fetchComPrazo, PRAZOS_MS } from "./fetch-timeout.ts";

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const NOMINATIM_USER_AGENT =
  Deno.env.get("NOMINATIM_USER_AGENT") ??
  "Promo-Lux-EdgeGeocode/1.0 (+https://promolux.com.br)";

const geocodeCache = new Map<string, { lat: number; lng: number } | null>();
const GEOCODE_CACHE_MAX = 500;
let ultimaChamadaNominatim = 0;

function dormir(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function geocodificar(
  location: string,
): Promise<{ lat: number; lng: number } | null> {
  const chave = location.trim().toLowerCase();
  if (!chave) return null;
  if (geocodeCache.has(chave)) return geocodeCache.get(chave)!;

  // Espaca as chamadas externas em ~1,1 s, mesmo requisito que o front
  // cumpria com setTimeout e que agora fica do lado do servidor.
  const espera = 1100 - (Date.now() - ultimaChamadaNominatim);
  if (espera > 0) await dormir(espera);
  ultimaChamadaNominatim = Date.now();

  let resultado: { lat: number; lng: number } | null = null;
  try {
    const alvo = new URL(NOMINATIM_URL);
    alvo.searchParams.set("format", "json");
    alvo.searchParams.set("limit", "1");
    alvo.searchParams.set("q", location);
    const res = await fetchComPrazo(
      alvo.toString(),
      {
        headers: {
          "User-Agent": NOMINATIM_USER_AGENT,
          Accept: "application/json",
        },
      },
      { prazoMs: PRAZOS_MS.buscaLugares, rotulo: "nominatim" },
    );
    if (res.ok) {
      const dados = await res.json().catch(() => []);
      const primeiro = Array.isArray(dados) ? dados[0] : null;
      const lat = primeiro ? parseFloat(String(primeiro.lat)) : NaN;
      const lng = primeiro ? parseFloat(String(primeiro.lon)) : NaN;
      if (Number.isFinite(lat) && Number.isFinite(lng))
        resultado = { lat, lng };
    }
  } catch (err) {
    console.warn(
      JSON.stringify({
        level: "warn",
        function: "gmaps-proxy",
        msg: "geocode_falhou",
        location,
        error: (err as Error).message,
        ts: new Date().toISOString(),
      }),
    );
  }

  if (geocodeCache.size >= GEOCODE_CACHE_MAX) geocodeCache.clear();
  geocodeCache.set(chave, resultado);
  return resultado;
}
