import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TrendingDown } from "lucide-react";
import {
  useLostReasons,
  useLostReasonSeed,
  CATEGORY_LABEL,
} from "@/hooks/useLostReasons";
import { DataError } from "@/components/lux/DataError";

/**
 * Captura do motivo quando o negocio vai para uma etapa de perda (etapa 107).
 *
 * Nada exigia `lost_reason_id` ao entrar em etapa de perda, e por isso o
 * relatorio `deal_lost_reason_stats` ficava vazio. O ponto de captura tem de
 * estar no momento da movimentacao -- preencher depois, no detalhe, ninguem faz.
 */
export function LostReasonPromptDialog({
  open,
  onOpenChange,
  dealTitle,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  dealTitle: string;
  onConfirm: (lostReasonId: string, notes: string) => void;
  /** Chamado quando o usuario desiste: o negocio nao se move. */
  onCancel: () => void;
}) {
  const { reasons, isLoading, error, refetch } = useLostReasons();
  useLostReasonSeed();

  const [reasonId, setReasonId] = useState<string>("");
  const [notes, setNotes] = useState("");

  const active = reasons.filter((r) => r.active);
  // Sem a leitura não dá para dizer que a organização não tem motivo.
  const falhouALeitura = !!error && reasons.length === 0;
  const semCatalogo = !isLoading && !falhouALeitura && active.length === 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (v) return;
        onCancel();
        onOpenChange(false);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingDown
              className="h-4 w-4 text-destructive"
              aria-hidden="true"
            />
            Por que este negócio foi perdido?
          </DialogTitle>
          <DialogDescription>
            "{dealTitle}" vai para uma etapa de perdido. O motivo alimenta a
            análise de perdas.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <label
              htmlFor="lost-reason-select"
              className="text-[10px] uppercase tracking-wider text-muted-foreground"
            >
              Motivo
            </label>
            <Select value={reasonId} onValueChange={setReasonId}>
              <SelectTrigger
                id="lost-reason-select"
                aria-label="Motivo da perda"
              >
                <SelectValue
                  placeholder={isLoading ? "Carregando…" : "Selecione o motivo"}
                />
              </SelectTrigger>
              <SelectContent>
                {active.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.label} · {CATEGORY_LABEL[r.category]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {falhouALeitura && (
              <DataError
                message="Não foi possível carregar os motivos de perda."
                onRetry={() => void refetch()}
              />
            )}
            {semCatalogo && (
              <p className="text-xs text-muted-foreground mt-1">
                Nenhum motivo cadastrado para esta organização. Cadastre em
                Análise de perdas.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="lost-reason-notes"
              className="text-[10px] uppercase tracking-wider text-muted-foreground"
            >
              Observação (opcional)
            </label>
            <textarea
              id="lost-reason-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              placeholder="Detalhe que ajude a entender a perda"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-2">
          <Button
            variant="ghost"
            onClick={() => {
              onCancel();
              onOpenChange(false);
            }}
          >
            Cancelar
          </Button>
          <Button
            disabled={!reasonId}
            onClick={() => {
              if (!reasonId) return;
              onConfirm(reasonId, notes.trim());
              onOpenChange(false);
              setReasonId("");
              setNotes("");
            }}
          >
            Mover para perdido
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
