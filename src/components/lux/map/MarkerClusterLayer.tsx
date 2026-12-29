import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet.markercluster";
import { CompanyWithCoords, getMarkerIcon } from "./MapMarkerIcons";
import { popupDaEmpresa } from "./popupEmpresa";

export const MarkerClusterLayer = ({
  companies,
  registrarMarcadores,
  travarEnquadramento,
}: {
  companies: CompanyWithCoords[];
  /** Marcadores por id, para o pai abrir o popup certo e ler a empresa. */
  registrarMarcadores?: (porId: Map<string, L.Marker>) => void;
  /** Com centro escolhido, nao reenquadra a cada filtro: o usuario pode ter dado zoom. */
  travarEnquadramento?: boolean;
}) => {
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

    const markerPorId = new Map<string, L.Marker>();
    registrarMarcadores?.(markerPorId);

    companies.forEach((company) => {
      const marker = L.marker([company.lat, company.lng], {
        icon: getMarkerIcon(company.ipc_score ?? 0),
      });
      // O popup e HTML: o botao "usar como centro" chega por delegacao no
      // container do mapa (ver CompaniesMapView), nao por handler React.
      marker.bindPopup(popupDaEmpresa(company));
      markerPorId.set(company.id, marker);
      cluster.addLayer(marker);
    });

    map.addLayer(cluster);
    clusterRef.current = cluster;


    if (companies.length > 0 && !travarEnquadramento) {
      const bounds = L.latLngBounds(companies.map((c) => [c.lat, c.lng]));
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }

    return () => {
      if (clusterRef.current) map.removeLayer(clusterRef.current);
    };
  }, [companies, map, registrarMarcadores, travarEnquadramento]);

  return null;
};
