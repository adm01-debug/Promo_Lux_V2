import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Loader2, Search, Sparkles } from "lucide-react";
import { SUGGESTED_DEPARTMENTS_PT } from "@/lib/lusha/departmentMap";
import { cn } from "@/lib/utils";

interface Props {
  companyName: string;
  onCompanyNameChange: (valor: string) => void;
  selectedDepts: Set<string>;
  onToggleDept: (departamento: string) => void;
  onSearch: () => void;
  canSearch: boolean;
  isSearching: boolean;
  pendingCount: number;
  onEnrichAll: () => void;
  isEnriching: boolean;
}

/**
 * Parte 1 da tela do Oráculo: escolher a empresa e os departamentos e disparar
 * a busca de decisores. Separada do envio ao funil em A-111 (E111).
 */
export function OracleSearchCard({
  companyName,
  onCompanyNameChange,
  selectedDepts,
  onToggleDept,
  onSearch,
  canSearch,
  isSearching,
  pendingCount,
  onEnrichAll,
  isEnriching,
}: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          Oracle v2 — Busca de decisores (sem crédito Lusha)
        </CardTitle>
        <CardDescription>
          Selecione a empresa e os departamentos. A automação busca os decisores
          na Lusha (sem consumir crédito) e depois usa o LeadContact para revelar
          e-mail e telefone.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="oracle-company">Empresa</Label>
          <Input
            id="oracle-company"
            placeholder="Ex.: Ambev, Vale, Itaú..."
            value={companyName}
            onChange={(e) => onCompanyNameChange(e.target.value)}
            disabled={isSearching}
          />
        </div>

        <div className="space-y-2">
          <Label>Departamentos</Label>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_DEPARTMENTS_PT.map((d) => {
              const active = selectedDepts.has(d);
              return (
                <Badge
                  key={d}
                  variant={active ? "default" : "outline"}
                  className={cn(
                    "cursor-pointer transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted",
                  )}
                  onClick={() => onToggleDept(d)}
                >
                  {d}
                </Badge>
              );
            })}
          </div>
        </div>

        <div className="flex gap-2 pt-2">
          <Button onClick={onSearch} disabled={!canSearch} aria-busy={isSearching}>
            {isSearching ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Search className="h-4 w-4 mr-2" />
            )}
            Buscar decisores
          </Button>
          {pendingCount > 0 && (
            <Button
              variant="secondary"
              onClick={onEnrichAll}
              disabled={isEnriching}
              aria-busy={isEnriching}
            >
              {isEnriching ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Sparkles className="h-4 w-4 mr-2" />
              )}
              Enriquecer {pendingCount} pendente(s)
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}