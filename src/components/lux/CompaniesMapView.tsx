import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { MapContainer, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import { db } from "@/integrations/supabase/withOrg";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { MapPin, Filter, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { extractCoords, geocodeLocation, type CompanyWithCoords } from "./map/MapMarkerIcons";
import { gmapsApi } from "@/lib/api/gmaps";
import { MarkerClusterLayer } from "./map/MarkerClusterLayer";
import { MapFilters } from "./map/MapFilters";
import { dentroDoRaio, type Ponto } from "@/lib/geo";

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

export const CompaniesMapView = () => {
  const [minScore, setMinScore] = useState(0);
  const [selectedSector, setSelectedSector] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [radiusKm, setRadiusKm] = useState(0);
  const [showFilters, setShowFilters] = useState(true);
  // Centro escolhido pelo usuário (clique no mapa, balão da empresa ou endereço).
  // `null` mantém o padrão: a primeira empresa com coordenada.
  const [centroEscolhido, setCentroEscolhido] = useState<Ponto | null>(null);
  const [enderecoCentro, setEnderecoCentro] = useState("");
  const [buscandoEndereco, setBuscandoEndereco] = useState(false);
  const [geocodingCount, setGeocodingCount] = useState(0);
  const [isGeocoding, setIsGeocoding] = useState(false);
  // Empresas já enviadas ao geocoder nesta montagem: evita reenviar em laço
  // quando a gravação não acontece (endereço não encontrado ou conflito de versão).
  const geocodeTentadosRef = useRef<Set<string>>(new Set());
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
<<<<<<< HEAD
   * Centro do raio. O vendedor escolhe de onde medir: clicando no mapa ou
   * "usar esta empresa" no balão. Sem escolha, vale a primeira empresa com
   * coordenada — o mesmo padrão de antes, para quem só quer ver o mapa.
   * `escolhido` guarda a decisão e sobrevive a mudanças no filtro; se a empresa
   * de onde se escolheu sumir da lista, o centro escolhido continua valendo
   * porque é um ponto geográfico, não uma empresa.
   */
  const [escolhido, setEscolhido] = useState<{ lat: number; lng: number } | null>(null);

  const center = useMemo(
    () =>
      escolhido ??
      (allMappable.length > 0 ? { lat: allMappable[0].lat, lng: allMappable[0].lng } : null),
    [escolhido, allMappable],
  );
=======
   * Centro do raio: o ponto escolhido pelo usuário ou, sem escolha, a primeira
   * empresa com coordenada. É a mesma referência do recorte e do `MapContainer`,
   * então o que a tela desenha é o que o filtro usa.
   */
  const center = useMemo<Ponto | null>(() => {
    if (centroEscolhido) return centroEscolhido;
    return allMappable.length > 0 ? { lat: allMappable[0].lat, lng: allMappable[0].lng } : null;
  }, [centroEscolhido, allMappable]);

  // Uma empresa pode sair do mapa (filtro, recarga) e o centro escolhido
  // continua válido: ele é um ponto, não a empresa.
  const nomeDoCentro = useMemo(() => {
    if (!centroEscolhido) return null;
    const dona = allMappable.find(
      (c) => Math.abs(c.lat - centroEscolhido.lat) < 1e-6 && Math.abs(c.lng - centroEscolhido.lng) < 1e-6,
    );
    return dona ? `Empresa: ${dona.name}` : "Ponto escolhido no mapa";
  }, [centroEscolhido, allMappable]);

  const escolherCentro = useCallback((ponto: Ponto) => {
    setCentroEscolhido(ponto);
    setEnderecoCentro("");
  }, []);

  const buscarEndereco = useCallback(async () => {
    const alvo = enderecoCentro.trim();
    if (!alvo) return;
    setBuscandoEndereco(true);
    try {
      const ponto = await geocodeLocation(alvo);
      if (!ponto) {
        toast({ title: "Endereço não localizado", description: `Não achamos "${alvo}".`, variant: "destructive" });
        return;
      }
      setCentroEscolhido(ponto);
    } catch (erro) {
      toast({
        title: "Não foi possível buscar o endereço",
        description: erro instanceof Error ? erro.message : undefined,
        variant: "destructive",
      });
    } finally {
      setBuscandoEndereco(false);
    }
  }, [enderecoCentro, toast]);
>>>>>>> refs/tmp/pr818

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
    minScore > 0 || selectedSector !== "all" || searchQuery.trim() !== "" || radiusKm > 0 ||
    centroEscolhido !== null;

  const clearFilters = () => {
    setMinScore(0);
    setSelectedSector("all");
    setSearchQuery("");
    setRadiusKm(0);
    setCentroEscolhido(null);
    setEnderecoCentro("");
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
          centerLabel={nomeDoCentro}
          centerEscolhido={centroEscolhido !== null}
          enderecoCentro={enderecoCentro} onEnderecoCentroChange={setEnderecoCentro}
          onBuscarEndereco={buscarEndereco} buscandoEndereco={buscandoEndereco}
          onLimparCentro={() => { setCentroEscolhido(null); setEnderecoCentro(""); }}
        />
      )}

      <div className="glass rounded-lg overflow-hidden" style={{ height: "clamp(350px, 60vh, 600px)" }}>
        {/* O clique em qualquer ponto do mapa vira o centro do raio (E094). */}
        {isLoading ? (
          <div className="h-full flex items-center justify-center">
            <p className="text-sm text-muted-foreground animate-pulse">Carregando mapa...</p>
          </div>
        ) : (
          <MapContainer
<<<<<<< HEAD
            key={`map-${filtered.length}-${filtered[0]?.lat ?? 0}-${filtered[0]?.lng ?? 0}-${escolhido?.lat ?? ""}-${escolhido?.lng ?? ""}`}
            center={filtered.length > 0 ? [filtered[0].lat, filtered[0].lng] : [-14.235, -51.925]}
=======
            key="mapa-empresas"
            center={center ? [center.lat, center.lng] : [-14.235, -51.925]}
>>>>>>> refs/tmp/pr818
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
              centro={center}
<<<<<<< HEAD
              radiusKm={radiusKm}
              onEscolherCentro={radiusKm > 0 ? setEscolhido : undefined}
=======
              raioKm={radiusKm}
              onEscolherCentro={escolherCentro}
              onUsarEmpresaComoCentro={(empresa) => escolherCentro({ lat: empresa.lat, lng: empresa.lng })}
>>>>>>> refs/tmp/pr818
            />
          </MapContainer>
        )}
      </div>
    </div>
  );
};
