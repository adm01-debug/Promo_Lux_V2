import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trash2, Plus, ChevronUp, ChevronDown } from "lucide-react";
import { useDealStages, type DealStage } from "@/hooks/useDeals";
import { useConfirm } from "@/hooks/confirm-context";

interface Props { open: boolean; onOpenChange: (o: boolean) => void; }

/** E103: tipo da etapa na tela. `won` e `lost` fecham o funil. */
const TIPOS: { value: DealStage["type"]; label: string }[] = [
  { value: "open", label: "Aberta" },
  { value: "won", label: "Ganha" },
  { value: "lost", label: "Perdida" },
];

/**
 * E103: move a etapa `id` uma casa para cima ou para baixo e regrava a
 * `position` só das duas afetadas — é o que o kanban lê para ordenar.
 */
export function trocaDePosicao(etapas: DealStage[], id: string, dir: -1 | 1): { id: string; position: number }[] {
  const ordenadas = [...etapas].sort((a, b) => a.position - b.position);
  const indice = ordenadas.findIndex((e) => e.id === id);
  const alvo = indice + dir;
  if (indice < 0 || alvo < 0 || alvo >= ordenadas.length) return [];
  const arrastada = ordenadas[indice];
  const vizinha = ordenadas[alvo];
  return [
    { id: arrastada.id, position: vizinha.position },
    { id: vizinha.id, position: arrastada.position },
  ];
}

export function StagesManagerDialog({ open, onOpenChange }: Props) {
  const { data: stages = [], createStage, updateStage, deleteStage } = useDealStages();
  const confirm = useConfirm();
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState("#D4A520");
  const [newType, setNewType] = useState<DealStage["type"]>("open");

  const mover = async (id: string, dir: -1 | 1) => {
    for (const mudanca of trocaDePosicao(stages, id, dir)) {
      await updateStage.mutateAsync(mudanca);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass max-w-lg">
        <DialogHeader><DialogTitle>Estágios do Pipeline</DialogTitle></DialogHeader>
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {stages.map((s, idx) => (
            <div key={s.id} className="flex items-center gap-2 p-2 rounded-lg border border-border/40">
              <input
                type="color" value={s.color}
                onChange={(e) => updateStage.mutate({ id: s.id, color: e.target.value })}
                className="h-8 w-8 rounded cursor-pointer bg-transparent border border-border/40"
              />
              <Input
                defaultValue={s.name}
                onBlur={(e) => e.target.value !== s.name && updateStage.mutate({ id: s.id, name: e.target.value })}
                className="flex-1 h-8"
              />
              <Input
                type="number" min={0} max={100} defaultValue={s.probability}
                onBlur={(e) => updateStage.mutate({ id: s.id, probability: Number(e.target.value) })}
                className="w-16 h-8"
                title="Probabilidade %"
              />
              <Select
                value={s.type}
                onValueChange={(v) => updateStage.mutate({ id: s.id, type: v as DealStage["type"] })}
              >
                <SelectTrigger className="w-24 h-8" aria-label={`Tipo do estágio ${s.name}`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIPOS.map((t) => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                size="icon" variant="ghost" className="h-8 w-6"
                aria-label={`Mover estágio ${s.name} para cima`}
                disabled={idx === 0}
                onClick={() => mover(s.id, -1)}
              >
                <ChevronUp className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="icon" variant="ghost" className="h-8 w-6"
                aria-label={`Mover estágio ${s.name} para baixo`}
                disabled={idx === stages.length - 1}
                onClick={() => mover(s.id, 1)}
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="icon" variant="ghost"
                aria-label={`Remover estágio ${s.name}`}
                onClick={async () => {
                  const ok = await confirm({
                    title: `Remover estágio "${s.name}"?`,
                    description: "Negócios neste estágio podem precisar ser movidos. Esta ação não pode ser desfeita.",
                    confirmLabel: "Remover",
                    variant: "destructive",
                  });
                  if (ok) deleteStage.mutate(s.id);
                }}
                title="Remover"
              >
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </Button>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 pt-3 border-t border-border/40">
          <input type="color" value={newColor} onChange={(e) => setNewColor(e.target.value)}
            className="h-9 w-9 rounded cursor-pointer bg-transparent border border-border/40" />
          <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Novo estágio" className="flex-1" />
          <Select value={newType} onValueChange={(v) => setNewType(v as DealStage["type"])}>
            <SelectTrigger className="w-24 h-9" aria-label="Tipo do novo estágio">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TIPOS.map((t) => (
                <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            onClick={async () => {
              if (!newName.trim()) return;
              await createStage.mutateAsync({ name: newName.trim(), color: newColor, type: newType });
              setNewName(""); setNewColor("#D4A520"); setNewType("open");
            }}
          >
            <Plus className="h-4 w-4 mr-1" /> Adicionar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
