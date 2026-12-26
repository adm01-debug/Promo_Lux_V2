import type { CompanyTimelineEntry } from "@/lib/companyTimeline";
import { montarTimelineDoContato } from "@/lib/contactTimeline";
import {
  timelineColors,
  timelineIcons,
} from "@/components/lux/company-detail/timeline";
import { EmptyTab } from "@/components/lux/company-detail/tabs/EmptyTab";
import type { HistoricoDoContato } from "@/hooks/useContactTimeline";
import { CONSENTIMENTO_LABEL } from "@/lib/contactTimeline";

interface ContactHistoricoProps {
  historico: HistoricoDoContato | undefined;
  isLoading: boolean;
}

const RESUMO: { tipo: string; rotulo: string }[] = [
  { tipo: "outreach", rotulo: "Campanhas" },
  { tipo: "engagement", rotulo: "Engajamento" },
  { tipo: "deal", rotulo: "Negócios" },
  { tipo: "acquisition", rotulo: "Contatos" },
];

/**
 * Linha do tempo do decisor (G02-B3), aberta pela seta do cartão. Mostra a
 * conversa inteira com a pessoa antes da ligação: campanhas, negócios,
 * atividades, toques de LinkedIn e consentimento.
 */
export const ContactHistorico = ({
  historico,
  isLoading,
}: ContactHistoricoProps) => {
  if (isLoading) return <EmptyTab text="Carregando histórico..." />;

  const timeline: CompanyTimelineEntry[] = historico?.timeline ?? [];
  if (timeline.length === 0) {
    return (
      <EmptyTab text="Sem histórico com este contato: nenhuma campanha, negócio ou atividade registrada." />
    );
  }

  const contagem = RESUMO.map((r) => ({
    ...r,
    total: timeline.filter((e) => e.type === r.tipo).length,
  })).filter((r) => r.total > 0);

  return (
    <div
      className="mt-3 pt-3 border-t border-border/20"
      data-testid="contact-historico"
    >
      <div className="flex flex-wrap items-center gap-1.5 mb-3">
        {contagem.map((c) => (
          <span
            key={c.tipo}
            className="text-[9px] px-1.5 py-0.5 rounded-full bg-secondary/50 text-muted-foreground border border-border/40"
          >
            {c.total} {c.rotulo.toLowerCase()}
          </span>
        ))}
      </div>

      {historico && historico.consentimentos.length > 0 && (
        <div
          className="flex flex-wrap gap-1.5 mb-3"
          aria-label="Consentimento do titular"
        >
          {historico.consentimentos.map((c) => (
            <span
              key={c.finalidade}
              className={`text-[9px] px-1.5 py-0.5 rounded-full border ${
                c.status === "revogado"
                  ? "bg-destructive/10 text-destructive-text border-destructive/30"
                  : "bg-success/10 text-success-text border-success/30"
              }`}
              title={
                c.em
                  ? `Atualizado em ${new Date(c.em).toLocaleString("pt-BR")}`
                  : undefined
              }
            >
              {CONSENTIMENTO_LABEL[c.finalidade] ?? c.finalidade}: {c.status}
            </span>
          ))}
        </div>
      )}

      <ol className="relative max-h-72 overflow-y-auto pr-1">
        <div
          className="absolute left-[11px] top-2 bottom-2 w-px bg-border/30"
          aria-hidden
        />
        <div className="space-y-3">
          {timeline.map((entry) => (
            <li key={entry.id} className="flex gap-2.5 relative">
              <div
                className={`h-[24px] w-[24px] rounded-full border flex items-center justify-center flex-shrink-0 z-10 ${timelineColors[entry.type] ?? timelineColors.discovery}`}
              >
                {timelineIcons[entry.type] ?? timelineIcons.discovery}
              </div>
              <div className="flex-1 min-w-0 pb-0.5">
                <p className="text-xs font-medium text-foreground leading-tight">
                  {entry.action}
                </p>
                {entry.detail && (
                  <p className="text-[10px] text-muted-foreground mt-0.5 break-words">
                    {entry.detail}
                  </p>
                )}
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  {entry.date}
                </p>
              </div>
            </li>
          ))}
        </div>
      </ol>
    </div>
  );
};
