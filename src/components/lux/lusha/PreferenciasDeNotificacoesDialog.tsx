import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DEFAULT_NOTIF_PREFS, type NotifPrefs } from "@/components/lux/lusha/notifPrefs";

interface PreferenciasDeNotificacoesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prefs: NotifPrefs;
  onPrefsChange: (atualizar: (atual: NotifPrefs) => NotifPrefs) => void;
  permissao: NotificationPermission;
  onPedirPermissao: () => void;
}

/** Diálogo com as preferências de notificação das buscas da Lusha. */
export function PreferenciasDeNotificacoesDialog({
  open,
  onOpenChange,
  prefs,
  onPrefsChange,
  permissao,
  onPedirPermissao,
}: PreferenciasDeNotificacoesDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" /> Preferências de notificações
          </DialogTitle>
          <DialogDescription>
            Controle como você é avisado quando uma busca termina.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {/* Canais */}
          <div className="space-y-3">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Canais</p>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <Label className="text-sm">Notificação nativa do navegador</Label>
                <p className="text-xs text-muted-foreground">
                  Alerta do sistema operacional {permissao !== "granted" && "(permissão necessária)"}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {prefs.nativeEnabled && permissao !== "granted" && (
                  <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={onPedirPermissao}>
                    Permitir
                  </Button>
                )}
                <Switch
                  checked={prefs.nativeEnabled}
                  onCheckedChange={(v) => onPrefsChange((p) => ({ ...p, nativeEnabled: v }))}
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <Label className="text-sm">Centro de notificações do app</Label>
                <p className="text-xs text-muted-foreground">Persistido no seu histórico entre dispositivos.</p>
              </div>
              <Switch
                checked={prefs.inAppEnabled}
                onCheckedChange={(v) => onPrefsChange((p) => ({ ...p, inAppEnabled: v }))}
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <Label className="text-sm">Apenas quando a aba estiver oculta</Label>
                <p className="text-xs text-muted-foreground">Silencia notificações se você estiver com a página em foco.</p>
              </div>
              <Switch
                checked={prefs.hiddenTabOnly}
                onCheckedChange={(v) => onPrefsChange((p) => ({ ...p, hiddenTabOnly: v }))}
              />
            </div>
          </div>

          {/* Eventos */}
          <div className="space-y-3 border-t border-border/50 pt-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Eventos</p>
            <div className="flex items-center justify-between gap-3">
              <Label className="text-sm">Notificar em falhas</Label>
              <Switch
                checked={prefs.notifyOnFailure}
                onCheckedChange={(v) => onPrefsChange((p) => ({ ...p, notifyOnFailure: v }))}
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label className="text-sm">Notificar em cancelamentos</Label>
              <Switch
                checked={prefs.notifyOnCancel}
                onCheckedChange={(v) => onPrefsChange((p) => ({ ...p, notifyOnCancel: v }))}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-sm">Considerar "longa" a partir de (segundos)</Label>
              <Input
                type="number"
                min={1}
                max={600}
                value={Math.round(prefs.thresholdMs / 1000)}
                onChange={(e) => {
                  const s = Math.max(1, Math.min(600, Number(e.target.value) || 15));
                  onPrefsChange((p) => ({ ...p, thresholdMs: s * 1000 }));
                }}
                className="h-8"
              />
            </div>
          </div>

          {/* Repetição */}
          <div className="space-y-3 border-t border-border/50 pt-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Repetição</p>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <Label className="text-sm">Repetir até você focar a aba</Label>
                <p className="text-xs text-muted-foreground">Reenvia a notificação nativa em intervalos regulares.</p>
              </div>
              <Switch
                checked={prefs.repeatUntilFocus}
                onCheckedChange={(v) => onPrefsChange((p) => ({ ...p, repeatUntilFocus: v }))}
              />
            </div>
            {prefs.repeatUntilFocus && (
              <div className="space-y-1">
                <Label className="text-sm">Intervalo (segundos)</Label>
                <Input
                  type="number"
                  min={5}
                  max={600}
                  value={Math.round(prefs.repeatIntervalMs / 1000)}
                  onChange={(e) => {
                    const s = Math.max(5, Math.min(600, Number(e.target.value) || 30));
                    onPrefsChange((p) => ({ ...p, repeatIntervalMs: s * 1000 }));
                  }}
                  className="h-8"
                />
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-border/50">
          <Button type="button" variant="ghost" size="sm" onClick={() => onPrefsChange(() => DEFAULT_NOTIF_PREFS)}>
            Restaurar padrões
          </Button>
          <Button type="button" size="sm" onClick={() => onOpenChange(false)}>Concluído</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
