import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Crosshair, Loader2, MapPin, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

/** Raio em km. `0` significa "sem limite" (filtro desligado). */
const RAIOS_KM = [0, 50, 100, 250, 500, 1000];

interface MapFiltersProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  minScore: number;
  onMinScoreChange: (v: number) => void;
  selectedSector: string;
  onSectorChange: (s: string) => void;
  sectors: string[];
  filteredCount: number;
  radiusKm: number;
  onRadiusChange: (km: number) => void;
  /** Centro do raio; `null` quando nenhuma empresa está desenhada no mapa. */
  center: { lat: number; lng: number } | null;
  /** De onde veio o centro: nome da empresa ou "Ponto escolhido no mapa". */
  centerLabel?: string | null;
  /** `true` quando o usuário escolheu o ponto (e não o padrão). */
  centerEscolhido?: boolean;
  /** Endereço digitado para virar centro (E094). */
  enderecoCentro?: string;
  onEnderecoCentroChange?: (v: string) => void;
  onBuscarEndereco?: () => void;
  buscandoEndereco?: boolean;
  onLimparCentro?: () => void;
}

export const MapFilters = ({
  searchQuery, onSearchChange, minScore, onMinScoreChange,
  selectedSector, onSectorChange, sectors, filteredCount,
  radiusKm, onRadiusChange, center,
  centerLabel, centerEscolhido = false, enderecoCentro = "", onEnderecoCentroChange, onBuscarEndereco,
  buscandoEndereco = false, onLimparCentro,
}: MapFiltersProps) => (
  <div className="glass rounded-lg p-4 space-y-4">
    <div className="relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
      <Input
        placeholder="Buscar empresa por nome, localização ou setor..."
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
        className="pl-9 h-9 text-sm"
      />
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-2">
        <Label className="text-xs text-muted-foreground">
          IPC Score mínimo: <span className="text-primary font-mono font-bold">{minScore}</span>
        </Label>
        <Slider value={[minScore]} onValueChange={([v]) => onMinScoreChange(v)} min={0} max={100} step={5} />
        <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
          <span>0</span><span>25</span><span>50</span><span>75</span><span>100</span>
        </div>
      </div>
      <div className="space-y-2">
        <Label className="text-xs text-muted-foreground">Setor</Label>
        <Select value={selectedSector} onValueChange={onSectorChange}>
          <SelectTrigger className="h-9 text-sm">
            <SelectValue placeholder="Todos os setores" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os setores</SelectItem>
            {sectors.map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
    <div className="space-y-2">
      <Label className="text-xs text-muted-foreground">
        Raio a partir do centro
        {radiusKm > 0 && <span className="text-primary font-mono font-bold"> · {radiusKm} km</span>}
      </Label>
      <Select
        value={String(radiusKm)}
        onValueChange={(v) => onRadiusChange(Number(v))}
        disabled={!center}
      >
        <SelectTrigger className="h-9 text-sm">
          <SelectValue placeholder="Sem limite de distância" />
        </SelectTrigger>
        <SelectContent>
          {RAIOS_KM.map((km) => (
            <SelectItem key={km} value={String(km)}>
              {km === 0 ? "Sem limite de distância" : `${km} km`}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="flex items-center justify-between gap-2 rounded-md border border-border/40 px-2 py-1.5">
        <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
          <Crosshair className="h-3 w-3 shrink-0 text-primary" />
          {center ? (
            <span className="truncate">
              Centro: <span className="text-foreground" data-testid="nome-centro">{centerLabel ?? "primeira empresa do mapa"}</span>
            </span>
          ) : (
            <span>Clique no mapa para escolher o centro</span>
          )}
        </span>
        {onLimparCentro && (
          <Button
            variant="ghost" size="sm" className="h-6 gap-1 px-1.5 text-[10px]"
            onClick={onLimparCentro} aria-label="Voltar ao centro padrão"
          >
            <X className="h-3 w-3" /> Padrão
          </Button>
        )}
      </div>
      {onEnderecoCentroChange && onBuscarEndereco && (
        <form
          className="flex gap-2"
          onSubmit={(e) => { e.preventDefault(); onBuscarEndereco(); }}
        >
          <div className="relative flex-1">
            <MapPin className="absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={enderecoCentro}
              onChange={(e) => onEnderecoCentroChange(e.target.value)}
              placeholder="Centralizar num endereço (ex.: Curitiba, PR)"
              aria-label="Endereço do centro do raio"
              className="h-8 pl-8 text-xs"
            />
          </div>
          <Button type="submit" size="sm" className="h-8 gap-1 text-xs" disabled={buscandoEndereco || !enderecoCentro.trim()}>
            {buscandoEndereco ? <Loader2 className="h-3 w-3 animate-spin" /> : <Crosshair className="h-3 w-3" />}
            Centralizar
          </Button>
        </form>
      )}
      <p className="text-[10px] text-muted-foreground">
        {center
<<<<<<< HEAD
          ? "A distância é medida do centro escolhido até cada empresa. Escolha o centro clicando no mapa ou usando \"usar esta empresa como centro\" no balão."
=======
          ? centerEscolhido
            ? "A distância é medida do centro escolhido até cada empresa. Clique no mapa, busque um endereço ou use o balão de uma empresa."
            : "A distância é medida do centro do mapa até cada empresa. Clique no mapa, busque um endereço ou use o balão de uma empresa."
>>>>>>> refs/tmp/pr818
          : "Sem empresa com coordenada no mapa: o raio fica indisponível."}
      </p>
    </div>
    <div className="flex items-center gap-4 text-[10px] text-muted-foreground pt-1 border-t border-border/30">
      <span className="flex items-center gap-1">
        <span className="w-2.5 h-2.5 rounded-full bg-success" /> IPC ≥ 70
      </span>
      <span className="flex items-center gap-1">
        <span className="w-2.5 h-2.5 rounded-full bg-primary" /> IPC 40–69
      </span>
      <span className="flex items-center gap-1">
        <span className="w-2.5 h-2.5 rounded-full bg-destructive" /> IPC &lt; 40
      </span>
      <span className="ml-auto font-mono">{filteredCount} resultados</span>
    </div>
  </div>
);
