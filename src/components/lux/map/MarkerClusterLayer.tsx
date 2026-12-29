import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet.markercluster";
import { CompanyWithCoords, getMarkerIcon } from "./MapMarkerIcons";
import { popupDaEmpresa } from "./popupEmpresa";
import { Circle } from "react-leaflet";
import type { Ponto } from "@/lib/geo";

<<<<<<< HEAD
export interface CentroDoRaio {
  lat: number;
  lng: number;
}

interface PropsMarkerClusterLayer {
  companies: CompanyWithCoords[];
  /** Centro do raio. `null` usa a primeira empresa desenhada. */
  centro?: CentroDoRaio | null;
  /** Raio em km; `0` significa sem limite e não desenha o círculo. */
  radiusKm?: number;
  /** Clique no mapa ou "usar esta empresa" no balão. */
  onEscolherCentro?: (centro: CentroDoRaio) => void;
}

/**
 * Desenha as empresas e o alcance do raio. Sem `onEscolherCentro` o mapa é só
 * leitura; com ele, um clique no mapa move o centro e o balão de cada empresa
 * oferece "usar esta empresa", que é o caminho natural de quem está olhando o
 * concorrente e quer medir a partir dele.
 */
export const MarkerClusterLayer = ({
  companies,
  centro,
  radiusKm = 0,
  onEscolherCentro,
}: PropsMarkerClusterLayer) => {
=======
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
>>>>>>> refs/tmp/pr818
  const map = useMap();
  const clusterRef = useRef<L.MarkerClusterGroup | null>(null);
  const circuloRef = useRef<L.Circle | null>(null);
  const pinoRef = useRef<L.CircleMarker | null>(null);
  // Ref espelhando o callback: os handlers do Leaflet são criados uma vez e
  // não podem enxergar a prop antiga.
  const escolherCentroRef = useRef(onEscolherCentro);
  useEffect(() => {
    escolherCentroRef.current = onEscolherCentro;
  }, [onEscolherCentro]);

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
<<<<<<< HEAD
      marker.bindPopup(
        popupDaEmpresa(company, {
          rotuloUsarComoCentro: escolherCentroRef.current ? "Usar esta empresa como centro" : undefined,
        }),
      );
      marker.on("popupopen", (evento) => {
        const elemento = (evento as L.PopupEvent).popup.getElement();
        const botao = elemento?.querySelector<HTMLButtonElement>('[data-acao="usar-como-centro"]');
        if (!botao) return;
        botao.onclick = () => {
          escolherCentroRef.current?.({ lat: company.lat, lng: company.lng });
          map.closePopup();
        };
=======
      marker.bindPopup(popupDaEmpresa(company));
      // O popup é HTML; o botão é ligado aqui porque o Leaflet não dá handler nativo.
      marker.on("popupopen", (evento) => {
        const alvo = (evento as L.PopupEvent).popup.getElement()
          ?.querySelector<HTMLElement>("[data-usar-como-centro]");
        if (alvo) alvo.onclick = () => onUsarEmpresaComoCentro(company);
>>>>>>> refs/tmp/pr818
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

<<<<<<< HEAD
  // Alcance do raio: circulo geodesico (o raio e medido em km, nao em pixels).
  useEffect(() => {
    if (circuloRef.current) { map.removeLayer(circuloRef.current); circuloRef.current = null; }
    if (pinoRef.current) { map.removeLayer(pinoRef.current); pinoRef.current = null; }

    if (!centro) return;

    pinoRef.current = L.circleMarker([centro.lat, centro.lng], {
      radius: 6,
      color: "hsl(45 80% 55%)",
      weight: 2,
      fillColor: "hsl(45 80% 55%)",
      fillOpacity: 1,
    }).addTo(map);

    if (radiusKm > 0) {
      circuloRef.current = L.circle([centro.lat, centro.lng], {
        radius: radiusKm * 1000,
        color: "hsl(45 80% 55%)",
        weight: 1.5,
        fillColor: "hsl(45 80% 55%)",
        fillOpacity: 0.08,
        dashArray: "6 6",
      }).addTo(map);
    }

    return () => {
      if (circuloRef.current) { map.removeLayer(circuloRef.current); circuloRef.current = null; }
      if (pinoRef.current) { map.removeLayer(pinoRef.current); pinoRef.current = null; }
    };
  }, [centro, radiusKm, map]);

  // Clique no mapa escolhe o centro do raio.
  useEffect(() => {
    if (!escolherCentroRef.current) return;
    const aoClicar = (evento: L.LeafletMouseEvent) => {
      escolherCentroRef.current?.({ lat: evento.latlng.lat, lng: evento.latlng.lng });
    };
    map.on("click", aoClicar);
    return () => { map.off("click", aoClicar); };
  }, [map, onEscolherCentro]);

  return null;
=======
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
>>>>>>> refs/tmp/pr818
};
