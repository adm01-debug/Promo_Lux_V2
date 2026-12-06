/**
 * Distância geodésica entre dois pontos, usada pelo filtro de raio do mapa.
 *
 * Fórmula de haversine com o raio médio da Terra. Serve para filtrar empresa
 * num raio de leitura (dezenas ou centenas de km), não para navegação: o erro
 * da esfera perfeita é de ~0,3%, desprezível para o caso.
 */
const RAIO_DA_TERRA_KM = 6371;

const emRadianos = (graus: number) => (graus * Math.PI) / 180;

export type Ponto = { lat: number; lng: number };

export function distanciaKm(a: Ponto, b: Ponto): number {
  const dLat = emRadianos(b.lat - a.lat);
  const dLng = emRadianos(b.lng - a.lng);
  const lat1 = emRadianos(a.lat);
  const lat2 = emRadianos(b.lat);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;

  return 2 * RAIO_DA_TERRA_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** `true` quando o ponto está dentro do raio. Raio `null`/`0` desliga o filtro. */
export function dentroDoRaio(
  centro: Ponto | null,
  ponto: Ponto,
  raioKm: number | null,
): boolean {
  if (!centro || !raioKm || raioKm <= 0) return true;
  return distanciaKm(centro, ponto) <= raioKm;
}
