import { useEffect, useRef } from "react";
import { Circle, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";

/** Ponto do centro do raio, em graus decimais. */
export type PontoRaio = { lat: number; lng: number };

/**
 * Centro do raio no mapa (A-107): desenha o circulo, marca o ponto e permite
 * escolher outro centro com um clique. Sem `ponto` nao desenha nada -- o raio
 * fica desligado ate o usuario abrir o seletor no filtro.
 */
export const RaioNoMapa = ({
  ponto,
  raioKm,
  onEscolher,
}: {
  ponto: PontoRaio;
  raioKm: number;
  onEscolher: (lat: number, lng: number) => void;
}) => {
  const map = useMap();
  // O clique chega pelo Leaflet, fora do ciclo do React: o handler vive num
  // ref atualizado em efeito, senao o registro pegaria a versao inicial.
  const onEscolherRef = useRef(onEscolher);
  useEffect(() => {
    onEscolherRef.current = onEscolher;
  }, [onEscolher]);

  useMapEvents({
    click: (e) => onEscolherRef.current(e.latlng.lat, e.latlng.lng),
  });

  useEffect(() => {
    map.getContainer().style.cursor = "crosshair";
    return () => {
      map.getContainer().style.cursor = "";
    };
  }, [map]);

  const anel = Math.min(Math.max(raioKm * 1000, 500), 2_000_000);
  return (
    <>
      {raioKm > 0 && (
        <Circle
          center={[ponto.lat, ponto.lng]}
          radius={anel}
          pathOptions={{
            color: "hsl(var(--primary))",
            weight: 2,
            fillColor: "hsl(var(--primary))",
            fillOpacity: 0.08,
          }}
        />
      )}
      <Circle
        center={[ponto.lat, ponto.lng]}
        radius={300}
        pathOptions={{
          color: "hsl(var(--primary))",
          weight: 2,
          fillColor: "hsl(var(--primary))",
          fillOpacity: 1,
        }}
      />
    </>
  );
};
