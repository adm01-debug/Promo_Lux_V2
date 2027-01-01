import { useContext } from "react";
import { Briefcase, History, Loader2, AlertTriangle, Mail, ShieldCheck, ShieldX } from "lucide-react";
import { QueryClient, QueryClientContext, QueryClientProvider } from "@tanstack/react-query";
import { useContactTimeline } from "@/hooks/useContactTimeline";
import { timelineColors, timelineIcons } from "@/components/lux/company-detail/timeline";
import { FINALIDADE_CONSENTIMENTO, STATUS_CONSENTIMENTO, ultimoContato } from "@/lib/contactTimeline";
import { Badge } from "@/components/ui/badge";

interface ContactHistoryProps {
  stakeholderId: string;
  /** Para achar o consentimento registrado só pelo e-mail do titular. */
  email?: string | null;
  /** Só busca quando a gaveta abre — a lista de contatos pode ter centenas. */
  aberto: boolean;
}

/**
 * Gaveta "Histórico" do cartão do contato (E100 / G02-B3).
 *
 * Responde, antes da ligação: por quais campanhas essa pessoa passou, abriu e
 * respondeu, em quais negócios ela é o contato principal, o que foi registrado
 * nessas conversas e se o consentimento de LGPD permite continuar falando com
 * ela. Fica fechada até o clique e não busca nada nesse estado.
 */
// Reserva para o cartão usado fora de tela com provider (lista simples, testes).
// Na tela vale o cliente do app: é ele que é limpo ao sair e ao trocar de empresa.
const clienteDoContato = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: false } },
});

export const ContactHistory = ({ stakeholderId, email, aberto }: ContactHistoryProps) => {
  const clienteDoApp = useContext(QueryClientContext);
  if (!aberto) return null;
  const gaveta = <GavetaDeHistorico stakeholderId={stakeholderId} email={email} aberto={aberto} />;
  if (clienteDoApp) return gaveta;
  return <QueryClientProvider client={clienteDoContato}>{gaveta}</QueryClientProvider>;
};

const GavetaDeHistorico = ({ stakeholderId, email, aberto }: ContactHistoryProps) => {
  const { data, isLoading, isError } = useContactTimeline({ id: stakeholderId, email }, aberto);

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-[10px] text-muted-foreground py-2">
        <Loader2 className="h-3 w-3 animate-spin" aria-hidden /> Carregando histórico...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex items-center gap-2 text-[10px] text-destructive-text py-2" role="alert">
        <AlertTriangle className="h-3 w-3" aria-hidden /> Não foi possível carregar o histórico deste contato.
      </div>
    );
  }

  const timeline = data?.timeline ?? [];
  const resumo = data?.resumo;
  const consentimentos = data?.consentimentos ?? [];
  const negocios = data?.negocios ?? 0;
  const ultimo = ultimoContato(timeline);

  return (
    <div
      className="mt-2 pt-2 border-t border-border/20"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-2 flex-wrap mb-2">
        <History className="h-3 w-3 text-muted-foreground" aria-hidden />
        <span className="text-[10px] font-medium text-foreground">Histórico</span>
        {resumo && resumo.campanhas > 0 && (
          <Badge variant="outline" className="text-[9px] gap-1 py-0 bg-secondary/40">
            <Mail className="h-2.5 w-2.5" aria-hidden />
            {resumo.campanhas} campanha{resumo.campanhas > 1 ? "s" : ""}
            {resumo.aberturas > 0 && ` · ${resumo.aberturas} abertura${resumo.aberturas > 1 ? "s" : ""}`}
            {resumo.respostas > 0 && ` · ${resumo.respostas} resposta${resumo.respostas > 1 ? "s" : ""}`}
          </Badge>
        )}
        {negocios > 0 && (
          <Badge variant="outline" className="text-[9px] gap-1 py-0 bg-secondary/40">
            <Briefcase className="h-2.5 w-2.5" aria-hidden />
            {negocios} negócio{negocios > 1 ? "s" : ""}
          </Badge>
        )}
        {resumo?.bloqueado && (
          <Badge variant="outline" className="text-[9px] py-0 bg-destructive/10 text-destructive-text border-destructive/30">
            Não contatar: {resumo.motivoBloqueio}
          </Badge>
        )}
      </div>

      {ultimo && (
        <p className="text-[10px] text-muted-foreground mb-2">
          Último toque: {ultimo.action} em {ultimo.date}
        </p>
      )}

      {consentimentos.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2" aria-label="Consentimento do titular">
          {consentimentos.map((c) => {
            // Só o que o mapa reconhece como concedido fica verde; o resto é bloqueio.
            const revogado = STATUS_CONSENTIMENTO[c.status.toLowerCase()]?.tipo !== "consent";
            return (
              <span
                key={c.finalidade}
                className={`text-[9px] px-1.5 py-0.5 rounded-full border inline-flex items-center gap-1 ${
                  revogado
                    ? "bg-destructive/10 text-destructive-text border-destructive/30"
                    : "bg-success/10 text-success-text border-success/30"
                }`}
                title={c.em ? `Atualizado em ${new Date(c.em).toLocaleDateString("pt-BR")}` : undefined}
              >
                {revogado ? (
                  <ShieldX className="h-2.5 w-2.5" aria-hidden />
                ) : (
                  <ShieldCheck className="h-2.5 w-2.5" aria-hidden />
                )}
                {FINALIDADE_CONSENTIMENTO[c.finalidade.toLowerCase()] ?? c.finalidade}
              </span>
            );
          })}
        </div>
      )}

      {timeline.length === 0 ? (
        <p className="text-[10px] text-muted-foreground italic py-1">
          Sem eventos registrados para este contato.
        </p>
      ) : (
        <ol className="relative space-y-2 max-h-72 overflow-y-auto pr-1">
          <div className="absolute left-[9px] top-2 bottom-2 w-px bg-border/30" aria-hidden />
          {timeline.map((entry) => (
            <li key={entry.id} className="flex gap-2 relative">
              <div
                className={`h-[20px] w-[20px] rounded-full border flex items-center justify-center flex-shrink-0 z-10 ${
                  timelineColors[entry.type] ?? timelineColors.discovery
                }`}
                aria-hidden
              >
                {timelineIcons[entry.type] ?? timelineIcons.discovery}
              </div>
              <div className="flex-1 min-w-0 pb-0.5">
                <p className="text-[11px] font-medium text-foreground leading-tight">{entry.action}</p>
                {entry.detail && (
                  <p className="text-[9px] text-muted-foreground mt-0.5 break-words">{entry.detail}</p>
                )}
                <p className="text-[9px] text-muted-foreground mt-0.5">{entry.date}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
};
