import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet.markercluster";
import { CompanyWithCoords, getMarkerIcon } from "./MapMarkerIcons";
import { popupDaEmpresa } from "./popupEmpresa";
import { Circle } from "react-leaflet";
import type { Ponto } from "@/lib/geo";

interface MarkerClusterLayerProps {
  companies: CompanyWithCoords[];
  /** Centro escolhido para o raio; `null` usa a primeira empresa desenhada. */
  centro: Ponto | null;
  /** Raio em km. `0` não desenha o círculo. */
  raioKm: number;
  /** Clique no mapa: devolve a coordenada para virar centro do raio. */
  onEscolherCentro: (ponto: Ponto) => void;
  /** Balão: usar as coordenadas desta empresa como centro. */
  onUsarEmpresaComoCentro: (empresa: CompanyWithCoords) => void;
}

export const MarkerClusterLayer = ({
  companies, centro, raioKm, onEscolherCentro, onUsarEmpresaComoCentro,
}: MarkerClusterLayerProps) => {
  const map = useMap();
  const clusterRef = useRef<L.MarkerClusterGroup | null>(null);

  useEffect(() => {
    if (clusterRef.current) map.removeLayer(clusterRef.current);

    const cluster = L.markerClusterGroup({
      chunkedLoading: true,
      maxClusterRadius: 50,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      iconCreateFunction: (c) => {
        const count = c.getChildCount();
        let size = "small";
        if (count > 50) size = "large";
        else if (count > 10) size = "medium";
        return L.divIcon({
          html: `<div style="
            background: hsl(var(--primary));
            color: #0A0D14;
            border-radius: 50%;
            width: ${size === "large" ? 48 : size === "medium" ? 40 : 32}px;
            height: ${size === "large" ? 48 : size === "medium" ? 40 : 32}px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 700;
            font-size: ${size === "large" ? 14 : 12}px;
            font-family: 'JetBrains Mono', monospace;
            box-shadow: 0 0 12px rgba(212, 165, 32, 0.4);
            border: 2px solid rgba(255,255,255,0.2);
          ">${count}</div>`,
          className: "",
          iconSize: L.point(size === "large" ? 48 : size === "medium" ? 40 : 32, size === "large" ? 48 : size === "medium" ? 40 : 32),
        });
      },
    });

    companies.forEach((company) => {
      const marker = L.marker([company.lat, company.lng], {
        icon: getMarkerIcon(company.ipc_score ?? 0),
      });
      marker.bindPopup(popupDaEmpresa(company));
      // O popup é HTML; o botão é ligado aqui porque o Leaflet não dá handler nativo.
      marker.on("popupopen", (evento) => {
        const alvo = (evento as L.PopupEvent).popup.getElement()
          ?.querySelector<HTMLElement>("[data-usar-como-centro]");
        if (alvo) alvo.onclick = () => onUsarEmpresaComoCentro(company);
      });
      cluster.addLayer(marker);
    });

    map.addLayer(cluster);
    clusterRef.current = cluster;

    if (companies.length > 0 && !centro) {
      const bounds = L.latLngBounds(companies.map((c) => [c.lat, c.lng]));
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }

    return () => {
      if (clusterRef.current) map.removeLayer(clusterRef.current);
    };
  }, [companies, map, centro, onUsarEmpresaComoCentro]);

  // Clique no mapa escolhe o centro. Registrado em efeito separado para o
  // recorte/cluster não recriar o handler a cada mudança de lista.
  useEffect(() => {
    const aoClicar = (e: L.LeafletMouseEvent) => onEscolherCentro({ lat: e.latlng.lat, lng: e.latlng.lng });
    map.on("click", aoClicar);
    return () => {
      map.off("click", aoClicar);
    };
  }, [map, onEscolherCentro]);

  if (!centro || raioKm <= 0) return null;

  return (
    <Circle
      center={[centro.lat, centro.lng]}
      radius={raioKm * 1000}
      pathOptions={{ color: "hsl(var(--primary))", weight: 2, fillOpacity: 0.06 }}
    />
  );
};
