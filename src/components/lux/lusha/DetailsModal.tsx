import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { DecisionMaker } from "./types";

export type DetailsKind = "certifications" | "courses" | "awards";

export interface DetailsModalState {
  type: DetailsKind;
  dm: DecisionMaker;
}

/**
 * Modal de detalhes de certificações/cursos/prêmios de um decisor.
 *
 * Extraído do `LushaIntelligenceView` (R32 do ADR 025) sem mudança de JSX: a
 * tabela de sessões já tinha saído para `SessionsPanel`. Fica aqui só a
 * montagem do conteúdo; quem guarda o estado é a view.
 */
export function DetailsModal({
  state,
  onClose,
}: {
  state: DetailsModalState | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={!!state} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        {state &&
          (() => {
            const { type, dm } = state;
            const config = {
              certifications: {
                emoji: "🎓",
                title: "Certificações",
                items: dm.linkedinCertifications ?? [],
                color: "text-primary",
              },
              courses: {
                emoji: "📚",
                title: "Cursos",
                items: dm.linkedinCourses ?? [],
                color: "text-foreground",
              },
              awards: {
                emoji: "🏆",
                title: "Prêmios",
                items: dm.linkedinAwards ?? [],
                color: "text-warning-text",
              },
            }[type];

            return (
              <>
                <DialogHeader>
                  <DialogTitle
                    className={`flex items-center gap-2 ${config.color}`}
                  >
                    <span className="text-2xl">{config.emoji}</span>
                    {config.title} ({config.items.length})
                  </DialogTitle>
                  <DialogDescription>
                    {dm.fullName}
                    {dm.jobTitle && ` — ${dm.jobTitle}`}
                    {dm.company && ` @ ${dm.company}`}
                  </DialogDescription>
                </DialogHeader>
                <ScrollArea className="max-h-[60vh] mt-2 pr-4">
                  {config.items.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-8 text-center">
                      Nenhum item disponível.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {config.items.map((item, idx) => (
                        <li
                          key={`${item}-${idx}`}
                          className="flex items-start gap-3 p-3 rounded-md border border-border/50 bg-muted/30 hover:bg-muted/50 transition-colors"
                        >
                          <span className="text-lg leading-none mt-0.5">
                            {config.emoji}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium break-words">
                              {item}
                            </p>
                          </div>
                          <Badge
                            variant="outline"
                            className="text-[10px] shrink-0"
                          >
                            #{idx + 1}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                </ScrollArea>
              </>
            );
          })()}
      </DialogContent>
    </Dialog>
  );
}
