import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { MapContainer, TileLayer } from "react-leaflet";
import type { Marker as MarcadorLeaflet } from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import { db } from "@/integrations/supabase/withOrg";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { MapPin, Filter, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { extractCoords, CompanyWithCoords } from "./map/MapMarkerIcons";
import { gmapsApi } from "@/lib/api/gmaps";
import { MarkerClusterLayer } from "./map/MarkerClusterLayer";
import { RaioNoMapa } from "./map/RaioNoMapa";
import { MapFilters } from "./map/MapFilters";
import { dentroDoRaio } from "@/lib/geo";

/**
 * Teto de empresas desenhadas no mapa. Sem ele a consulta trazia a base
 * inteira; com o cluster, 2.000 marcadores ja cobrem a leitura visual.
 */
const MAX_MAP_COMPANIES = 2000;

/**
 * Coordenadas de uma empresa. `latitude/longitude` sao as colunas que a
 * raspagem preenche; `lat/lng` sao as que o mapa grava apos geocodificar.
 * Ambas entram aqui para o mapa nao ignorar o que a coleta ja trouxe.
 */
type CoordSource = {  latitude?: number | null;
  longitude?: number | null;
  lat?: number | null;
  lng?: number | null;
  location?: string | null;
};

function coordsOf(c: CoordSource): { lat: number; lng: number } | null {
  return extractCoords(null, c.latitude ?? c.lat, c.longitude ?? c.lng);
}

/**
 * Centro do raio escolhido no mapa. `null` = usa a primeira empresa desenhada,
 * que era o comportamento antes de A-107. O "ponto" e o nome aparecem no filtro
 * para o vendedor saber de onde a distancia esta sendo medida.
 */
type CentroEscolhido = { lat: number; lng: number; rotulo: string };

export const CompaniesMapView = () => {
  const [minScore, setMinScore] = useState(0);
  const [selectedSector, setSelectedSector] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [radiusKm, setRadiusKm] = useState(0);
  const [centroEscolhido, setCentroEscolhido] = useState<CentroEscolhido | null>(null);
  const [enderecoDoCentro, setEnderecoDoCentro] = useState("");
  const [buscandoEndereco, setBuscandoEndereco] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const [geocodingCount, setGeocodingCount] = useState(0);
  const [isGeocoding, setIsGeocoding] = useState(false);
  // Empresas já enviadas ao geocoder nesta montagem: evita reenviar em laço
  // quando a gravação não acontece (endereço não encontrado ou conflito de versão).
  const geocodeTentadosRef = useRef<Set<string>>(new Set());
  // Marcadores desenhados pelo cluster: o popup e HTML do Leaflet, entao o
  // clique no botao chega por delegacao e precisa do marcador certo.
  const marcadoresRef = useRef<Map<string, MarcadorLeaflet>>(new Map());
  const registrarMarcadores = useCallback((porId: Map<string, MarcadorLeaflet>) => {
    marcadoresRef.current = porId;
  }, []);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: companies, isLoading } = useQuery({
    queryKey: ["companies-map"],
    queryFn: async () => {
      // Sem `raw_data` (dezenas de kB por empresa) e com teto: o mapa so
      // precisa de coordenadas, identificacao e nota (etapa 236).
      const { data, error } = await db
        .from("companies")
        .select("id, name, sector, location, email, phone, website, ipc_score, enriched, latitude, longitude, lat, lng")
        .order("ipc_score", { ascending: false })
        .limit(MAX_MAP_COMPANIES);
      if (error) throw error;
      return data;
    },
  });

  const geocodeCompanies = useCallback(async () => {
    if (!companies || isGeocoding) return;
    const needsGeocoding = companies.filter(
      (c) => !coordsOf(c) && c.location && !geocodeTentadosRef.current.has(c.id)
    );
    if (needsGeocoding.length === 0) return;
    needsGeocoding.forEach((c) => geocodeTentadosRef.current.add(c.id));

    setIsGeocoding(true);
    try {
      // A geocodificacao roda na edge (`gmaps-proxy?action=geocode`): o servidor
      // espaca as chamadas no limite do Nominatim e grava lat/lng das empresas.
      // Antes o navegador chamava o servico externo e esperava 1,1 s por empresa.
      const { gravadas, conflitos } = await gmapsApi.geocode({
        company_ids: needsGeocoding.map((c) => c.id),
      });
      setGeocodingCount(gravadas);
      if (gravadas > 0 || conflitos > 0) {
        queryClient.invalidateQueries({ queryKey: ["companies-map"] });
        toast({
          title:
            gravadas > 0
              ? `${gravadas} empresas geocodificadas com sucesso`
              : "Nenhuma coordenada gravada",
          description:
            conflitos > 0
              ? `${conflitos} alterada(s) por outra pessoa — nada foi sobrescrito.`
              : undefined,
        });
      }
    } catch (err) {
      toast({
        title: "Nao foi possivel geocodificar as empresas",
        description: (err as Error).message,
        variant: "destructive",
      });
    } finally {
      setIsGeocoding(false);
      setGeocodingCount(0);
    }
  }, [companies, isGeocoding, queryClient, toast]);

  useEffect(() => {
    // IIFE: a geocodificacao roda em continuacao assincrona, sem cascata no efeito.
    void (async () => {
      if (companies && !isGeocoding) {
        const needsGeo = companies.filter(
          (c) => !coordsOf(c) && c.location
        );
        if (needsGeo.length > 0) await geocodeCompanies();
      }
    })();
  }, [companies, isGeocoding, geocodeCompanies]);

  const allMappable = useMemo(() => {
    if (!companies) return [];
    return companies
      .map((c) => {
        const coords = coordsOf(c);
        if (!coords) return null;
        return { ...c, lat: coords.lat, lng: coords.lng } as CompanyWithCoords;
      })
      .filter(Boolean) as CompanyWithCoords[];
  }, [companies]);

  const sectors = useMemo(() => {
    const s = new Set<string>();
    allMappable.forEach((c) => { if (c.sector) s.add(c.sector); });
    return Array.from(s).sort();
  }, [allMappable]);

  /**
   * Centro do raio: o ponto escolhido no mapa (empresa, clique ou endereco).
   * Sem escolha, cai na primeira empresa com coordenada -- o comportamento
   * antigo, para quem nunca abriu o seletor nao perder o recorte.
   */
  const center = useMemo(() => {
    if (centroEscolhido) return { lat: centroEscolhido.lat, lng: centroEscolhido.lng };
    return allMappable.length > 0 ? { lat: allMappable[0].lat, lng: allMappable[0].lng } : null;
  }, [allMappable, centroEscolhido]);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return allMappable.filter((c) => {
      if ((c.ipc_score ?? 0) < minScore) return false;
      if (selectedSector !== "all" && c.sector !== selectedSector) return false;
      if (!dentroDoRaio(center, c, radiusKm)) return false;
      if (q && !c.name.toLowerCase().includes(q) && !(c.location ?? "").toLowerCase().includes(q) && !(c.sector ?? "").toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allMappable, minScore, selectedSector, searchQuery, center, radiusKm]);

  const totalCompanies = companies?.length ?? 0;
  const unmappable = totalCompanies - allMappable.length;
  const hasActiveFilters =
    minScore > 0 || selectedSector !== "all" || searchQuery.trim() !== "" || radiusKm > 0;

  const usarEmpresaComoCentro = useCallback(
    (empresa: CompanyWithCoords) => {
      setCentroEscolhido({ lat: empresa.lat, lng: empresa.lng, rotulo: empresa.name });
      toast({ title: `Centro do raio: ${empresa.name}` });
    },
    [toast],
  );

  const usarPontoComoCentro = useCallback(
    (lat: number, lng: number) => {
      setCentroEscolhido({
        lat,
        lng,
        rotulo: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      });
    },
    [],
  );

  const buscarEnderecoComoCentro = useCallback(async () => {
    const texto = enderecoDoCentro.trim();
    if (!texto) return;
    setBuscandoEndereco(true);
    try {
      // Reaproveita a acao `geocode` da edge: ja espaca as chamadas no limite
      // do Nominatim. Sem `company_ids`, nada e gravado no banco.
      const { resultados } = await gmapsApi.geocode({ locations: [texto] });
      const achado = resultados.find((r) => r.lat != null && r.lng != null);
      if (!achado) {
        toast({ title: "Endereco nao encontrado", variant: "destructive" });
        return;
      }
      setCentroEscolhido({ lat: achado.lat as number, lng: achado.lng as number, rotulo: texto });
    } catch (err) {
      toast({
        title: "Falha ao buscar o endereco",
        description: err instanceof Error ? err.message : undefined,
        variant: "destructive",
      });
    } finally {
      setBuscandoEndereco(false);
    }
  }, [enderecoDoCentro, toast]);

  const clearFilters = () => {
    setMinScore(0);
    setSelectedSector("all");
    setSearchQuery("");
    setRadiusKm(0);
    setCentroEscolhido(null);
    setEnderecoDoCentro("");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <MapPin className="h-6 w-6 text-primary" /> Mapa de Empresas
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            {filtered.length} de {totalCompanies} empresas no mapa
            {unmappable > 0 && ` · ${unmappable} sem coordenadas`}
            {hasActiveFilters && " (filtrado)"}
          </p>
        </div>
        <div className="flex gap-2 items-center">
          {isGeocoding && (
            <div className="flex items-center gap-1.5 text-xs text-primary">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Geocodificando... {geocodingCount}
            </div>
          )}
          <Button variant={showFilters ? "default" : "outline"} size="sm" className="gap-1.5 text-xs" onClick={() => setShowFilters(!showFilters)}>
            <Filter className="h-3.5 w-3.5" /> Filtros
            {hasActiveFilters && <Badge variant="secondary" className="ml-1 h-4 w-4 p-0 flex items-center justify-center text-[9px]">!</Badge>}
          </Button>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" className="gap-1.5 text-xs text-muted-foreground" onClick={clearFilters}>
              <X className="h-3.5 w-3.5" /> Limpar
            </Button>
          )}
        </div>
      </div>

      {showFilters && (
        <MapFilters
          searchQuery={searchQuery} onSearchChange={setSearchQuery}
          minScore={minScore} onMinScoreChange={setMinScore}
          selectedSector={selectedSector} onSectorChange={setSelectedSector}
          sectors={sectors} filteredCount={filtered.length}
          radiusKm={radiusKm} onRadiusChange={setRadiusKm} center={center}
          centroRotulo={centroEscolhido?.rotulo ?? null}
          endereco={enderecoDoCentro} onEnderecoChange={setEnderecoDoCentro}
          onBuscarEndereco={buscarEnderecoComoCentro} buscandoEndereco={buscandoEndereco}
          onLimparCentro={() => setCentroEscolhido(null)}
        />
      )}

      <div className="glass rounded-lg overflow-hidden" style={{ height: "clamp(350px, 60vh, 600px)" }}>
        {isLoading ? (
          <div className="h-full flex items-center justify-center">
            <p className="text-sm text-muted-foreground animate-pulse">Carregando mapa...</p>
          </div>
        ) : (
          <MapContainer
            key={`map-${filtered.length}-${filtered[0]?.lat ?? 0}-${filtered[0]?.lng ?? 0}`}
            center={filtered.length > 0 ? [filtered[0].lat, filtered[0].lng] : [-14.235, -51.925]}
            zoom={4}
            style={{ height: "100%", width: "100%" }}
            className="z-0"
          >
            <TileLayer
              attribution='&copy; <a href="https://carto.com/">CARTO</a>'
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            />
            <MarkerClusterLayer
              companies={filtered}
              registrarMarcadores={registrarMarcadores}
              travarEnquadramento={centroEscolhido !== null}
            />
            {center && (
              <RaioNoMapa ponto={center} raioKm={radiusKm} onEscolher={usarPontoComoCentro} />
            )}
            <BotaoCentroDoPopup
              empresas={allMappable}
              marcadores={marcadoresRef}
              onEscolher={usarEmpresaComoCentro}
            />
          </MapContainer>
        )}
      </div>
    </div>
  );
};

/**
 * O popup do Leaflet e HTML puro: nao da para pendurar onClick de React nele.
 * Este componente escuta o clique no container do mapa e descobre o marcador
 * aberto, reaproveitando o indice que o cluster registrou.
 */
const BotaoCentroDoPopup = ({
  empresas,
  marcadores,
  onEscolher,
}: {
  empresas: CompanyWithCoords[];
  marcadores: React.MutableRefObject<Map<string, MarcadorLeaflet>>;
  onEscolher: (empresa: CompanyWithCoords) => void;
}) => {
  const containerRef = useRef<HTMLElement | null>(null);
  const escolherRef = useRef(onEscolher);
  const empresasRef = useRef(empresas);
  useEffect(() => {
    escolherRef.current = onEscolher;
    empresasRef.current = empresas;
  }, [onEscolher, empresas]);

  useEffect(() => {
    const container = document.querySelector(".leaflet-container");
    if (!(container instanceof HTMLElement)) return;
    containerRef.current = container;

    const aoClicar = (evento: MouseEvent) => {
      const alvo = evento.target;
      if (!(alvo instanceof HTMLElement)) return;
      if (alvo.dataset.acao !== "usar-como-centro") return;
      // O ultimo marcador aberto e o dono do popup visivel.
      const aberto = Array.from(marcadores.current.entries()).find(([, m]) => m.isPopupOpen());
      if (!aberto) return;
      const empresa = empresasRef.current.find((e) => e.id === aberto[0]);
      if (empresa) escolherRef.current(empresa);
      aberto[1].closePopup();
    };

    container.addEventListener("click", aoClicar);
    return () => container.removeEventListener("click", aoClicar);
  }, [marcadores]);

  return null;
};