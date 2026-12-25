import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Loader2, MapPin, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";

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
  /** Nome do centro escolhido (empresa ou endereço); `null` = centro automático. */
  centroRotulo: string | null;
  endereco: string;
  onEnderecoChange: (v: string) => void;
  onBuscarEndereco: () => void;
  buscandoEndereco: boolean;
  onLimparCentro: () => void;
}

export const MapFilters = ({
  searchQuery, onSearchChange, minScore, onMinScoreChange,
  selectedSector, onSectorChange, sectors, filteredCount,
  radiusKm, onRadiusChange, center,
  centroRotulo, endereco, onEnderecoChange, onBuscarEndereco, buscandoEndereco, onLimparCentro,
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
        Raio a partir do centro do mapa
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
      <div className="flex gap-1.5">
        <Input
          placeholder="Endereço do centro (ex.: Curitiba)"
          value={endereco}
          onChange={(e) => onEnderecoChange(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") onBuscarEndereco(); }}
          className="h-8 text-xs"
          aria-label="Endereço do centro do raio"
        />
        <Button
          variant="outline" size="sm" className="h-8 px-2 text-xs shrink-0"
          onClick={onBuscarEndereco} disabled={buscandoEndereco || !endereco.trim()}
        >
          {buscandoEndereco ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Buscar"}
        </Button>
      </div>
      <p className="text-[10px] text-muted-foreground flex items-start gap-1">
        <MapPin className="h-3 w-3 mt-px shrink-0" />
        <span>
          {centroRotulo
            ? <>Centro: <strong>{centroRotulo}</strong> — clique no mapa ou em "Usar como centro do raio" para trocar.</>
            : center
              ? "Centro automático: a primeira empresa do mapa. Clique no mapa ou busque um endereço para escolher outro."
              : "Sem empresa com coordenada nem endereço escolhido: o raio fica indisponível."}
        </span>
        {centroRotulo && (
          <Button variant="ghost" size="sm" className="h-4 w-4 p-0 shrink-0" onClick={onLimparCentro} aria-label="Voltar ao centro automático">
            <X className="h-3 w-3" />
          </Button>
        )}
      </p>
    </div>
    <div className="flex items-center gap-4 text-[10px] text-muted-foreground pt-1 border-t border-border/30">
      <span className="flex items-center gap-1">
        <span className="w-2.5 h-2.5 rounded-full bg-green-500" /> IPC ≥ 70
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
