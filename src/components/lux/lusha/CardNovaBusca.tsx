import { Building2, Loader2, Search } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

interface GrupoDeDepartamentos {
  label: string;
  items: string[];
}

interface CardNovaBuscaProps {
  companyName: string;
  setCompanyName: (v: string) => void;
  selectedDepts: Set<string>;
  toggleDept: (departamento: string, marcado: boolean) => void;
  totalSelected: number;
  limparSelecao: () => void;
  grupos: GrupoDeDepartamentos[];
  buscando: boolean;
  podeBuscar: boolean;
  onBuscar: () => void;
}

/** Card "Nova busca" — busca gratuita por empresa e departamento (Oráculo). */
export function CardNovaBusca({
  companyName,
  setCompanyName,
  selectedDepts,
  toggleDept,
  totalSelected,
  limparSelecao,
  grupos,
  buscando,
  podeBuscar,
  onBuscar,
}: CardNovaBuscaProps) {
  return (
    <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Search className="h-4 w-4 text-primary" />
          Nova busca
        </CardTitle>
        <CardDescription>
          Selecione a empresa alvo e um ou mais departamentos para localizar decisores.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Empresa */}
        <div className="space-y-2">
          <Label htmlFor="lusha-company">Nome da empresa</Label>
          <div className="relative">
            <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="lusha-company"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Ex: Nestlé, Ambev, Lactalis..."
              className="pl-9"
              disabled={buscando}
            />
          </div>
        </div>

        {/* Departamentos */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Departamentos {totalSelected > 0 && <span className="text-muted-foreground font-normal">({totalSelected} selecionado{totalSelected > 1 ? "s" : ""})</span>}</Label>
            {totalSelected > 0 && (
              <button
                type="button"
                onClick={limparSelecao}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                Limpar seleção
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {grupos.map((group) => (
              <div
                key={group.label}
                className="rounded-xl border border-border/50 bg-background/40 p-3 space-y-2"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {group.label}
                </p>
                <div className="space-y-1.5">
                  {group.items.map((item) => {
                    const id = `dept-${item}`;
                    const checked = selectedDepts.has(item);
                    return (
                      <label
                        key={item}
                        htmlFor={id}
                        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                      >
                        <Checkbox
                          id={id}
                          checked={checked}
                          onCheckedChange={(c) => toggleDept(item, c === true)}
                          disabled={buscando}
                        />
                        <span className="text-sm">{item}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Ação */}
        <div className="flex items-center justify-end gap-3">
          <Button onClick={onBuscar} disabled={!podeBuscar} className="min-w-[180px]">
            {buscando ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Buscando decisores...
              </>
            ) : (
              <>
                <Search className="mr-2 h-4 w-4" />
                Buscar Decisores
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
