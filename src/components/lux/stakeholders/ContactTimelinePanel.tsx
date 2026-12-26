import { Loader2, TriangleAlert } from "lucide-react";
import { useContactTimeline } from "@/hooks/useContactTimeline";
import { timelineColors, timelineIcons } from "@/components/lux/company-detail/timeline";

interface ContactTimelinePanelProps {
  stakeholderId: string;
  email: string | null;
}

/**
 * Aba "Histórico" do cartão do contato (G02-B3): o vendedor vê a conversa
 * inteira com a pessoa antes de ligar, no mesmo desenho da timeline da empresa.
 */
export const ContactTimelinePanel = ({ stakeholderId, email }: ContactTimelinePanelProps) => {
  const { data, isLoading, isError } = useContactTimeline(stakeholderId, email);

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-[11px] text-muted-foreground py-3" aria-live="polite">
        <Loader2 className="h-3 w-3 animate-spin" /> Carregando histórico...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex items-center gap-2 text-[11px] text-destructive py-3">
        <TriangleAlert className="h-3 w-3" /> Não foi possível carregar o histórico.
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <p className="text-[11px] text-muted-foreground italic py-3" data-testid="historico-vazio">
        Sem eventos registrados para este contato.
      </p>
    );
  }

  return (
    <ol className="relative space-y-3 py-1" data-testid="historico-contato">
      <div className="absolute left-[11px] top-2 bottom-2 w-px bg-border/30" aria-hidden />
      {data.map((entry) => (
        <li key={entry.id} className="flex gap-3 relative">
          <div
            className={`h-[22px] w-[22px] rounded-full border flex items-center justify-center flex-shrink-0 z-10 ${
              timelineColors[entry.type] ?? timelineColors.discovery
            }`}
            aria-hidden
          >
            {timelineIcons[entry.type] ?? timelineIcons.discovery}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-medium text-foreground leading-tight">{entry.action}</p>
            {entry.detail && <p className="text-[10px] text-muted-foreground mt-0.5 break-words">{entry.detail}</p>}
            <p className="text-[10px] text-muted-foreground mt-0.5">{entry.date}</p>
          </div>
        </li>
      ))}
    </ol>
  );
};
