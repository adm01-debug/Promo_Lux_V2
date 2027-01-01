import { useMemo } from "react";
import { motion } from "framer-motion";
import { ShieldCheck, ShieldX, ShieldQuestion, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { toast } from "@/hooks/use-toast";
import type { CompanyStakeholder } from "@/hooks/useCompanyDetails";
import {
  FINALIDADES,
  FINALIDADE_LABEL,
  BASE_LEGAL_LABEL,
  ORIGEM_LABEL,
  useConsentimentoEmpresa,
  useRegistrarConsentimento,
  type Finalidade,
  type ConsentimentoVigente,
  type StatusConsentimento,
} from "@/hooks/useConsentimento";
import { EmptyTab } from "./EmptyTab";

interface ConsentTabProps {
  companyId: string;
  contacts: CompanyStakeholder[];
  isLoading: boolean;
}

const formatarData = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
};

const EstadoIcon = ({ status }: { status: StatusConsentimento | null }) => {
  if (status === "concedido") return <ShieldCheck className="h-3 w-3 text-success" />;
  if (status === "revogado") return <ShieldX className="h-3 w-3 text-destructive" />;
  return <ShieldQuestion className="h-3 w-3 text-muted-foreground" />;
};

/**
 * Gap H16 — aba de consentimento por titular (LGPD art. 8º).
 *
 * Mostra, por contato da empresa e por finalidade, o estado vigente derivado do
 * último evento de `consent_records`, e permite que gestores registrem concessão
 * ou revogação. Quem nunca teve evento aparece como "Não registrado" — e nesse
 * caso o envio segue liberado (legítimo interesse B2B), igual à regra
 * `consentimento_permite`.
 */
export const ConsentTab = ({ companyId, contacts, isLoading }: ConsentTabProps) => {
  const { activeOrg } = useActiveOrganization();
  const podeRegistrar = activeOrg?.role === "admin" || activeOrg?.role === "manager";

  const comEmail = useMemo(
    () => contacts.filter((c): c is CompanyStakeholder & { email: string } => !!c.email && c.email.trim().length > 0),
    [contacts],
  );
  const emails = useMemo(() => comEmail.map((c) => c.email), [comEmail]);

  const { data, isLoading: carregando } = useConsentimentoEmpresa(companyId, emails, !isLoading);
  const registrar = useRegistrarConsentimento(companyId);

  const estadoDe = (email: string, finalidade: Finalidade): ConsentimentoVigente | null => {
    const alvo = email.trim().toLowerCase();
    return (
      data?.vigente.find((v) => v.subject_email === alvo && v.finalidade === finalidade) ?? null
    );
  };

  const acao = async (
    contato: CompanyStakeholder & { email: string },
    finalidade: Finalidade,
    status: StatusConsentimento,
  ) => {
    try {
      await registrar.mutateAsync({
        email: contato.email,
        finalidade,
        status,
        stakeholderId: contato.id,
        evidencia:
          status === "revogado"
            ? `Revogação registrada na ficha da empresa em ${new Date().toISOString()}`
            : `Consentimento registrado na ficha da empresa em ${new Date().toISOString()}`,
      });
      toast({
        title: status === "concedido" ? "Consentimento registrado" : "Consentimento revogado",
        description: `${contato.email} · ${FINALIDADE_LABEL[finalidade]}`,
      });
    } catch (e) {
      toast({
        title: "Não foi possível registrar",
        description: e instanceof Error ? e.message : String(e),
        variant: "destructive",
      });
    }
  };

  // "Não quero contato": revoga toda finalidade de marketing do titular de uma vez
  // (o envio libera sozinho por finalidade; revogar todas fecha a porta de fechamento).
  // Nao apaga nem reescreve evento antigo — o historico e append-only.
  const naoQueroContato = async (
    contato: CompanyStakeholder & { email: string },
  ) => {
    const alvo = FINALIDADES.filter(
      (f) => !estadoDe(contato.email, f)?.status || estadoDe(contato.email, f)?.status !== "revogado",
    );
    const alvos = alvo.length ? alvo : FINALIDADES;
    try {
      for (const finalidade of alvos) {
        await registrar.mutateAsync({
          email: contato.email,
          finalidade,
          status: "revogado",
          stakeholderId: contato.id,
          evidencia: `Contato marcado como "não quero contato" na ficha da empresa em ${new Date().toISOString()}`,
        });
      }
      toast({
        title: "Contato bloqueado",
        description: `${contato.email} não receberá mais campanhas de marketing`,
      });
    } catch (e) {
      toast({
        title: "Não foi possível registrar",
        description: e instanceof Error ? e.message : String(e),
        variant: "destructive",
      });
    }
  };

  if (isLoading || carregando) return <EmptyTab text="Carregando consentimentos..." />;
  if (comEmail.length === 0) {
    return <EmptyTab text="Nenhum contato com e-mail. Registre o e-mail de um stakeholder para acompanhar o consentimento." />;
  }

  return (
    <div className="space-y-4">
      <p className="text-[11px] text-muted-foreground">
        Estado vigente por titular e finalidade. Sem registro = envio liberado (legítimo interesse B2B);
        revogado bloqueia o envio daquela finalidade. Cada alteração grava um evento novo — o histórico fica no
        rodapé e não pode ser apagado.
      </p>

      {comEmail.map((contato, i) => (
        <motion.div
          key={contato.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.04 }}
          className="glass rounded-lg p-3"
        >
          <div className="flex items-baseline gap-2 mb-2">
            <p className="text-sm font-medium text-foreground">{contato.full_name}</p>
            <p className="text-[10px] text-muted-foreground font-mono truncate">{contato.email}</p>
            {podeRegistrar && (
              <Button
                size="sm"
                variant="destructive"
                className="h-6 px-2 text-[10px] ml-auto flex-shrink-0"
                disabled={registrar.isPending}
                onClick={() => naoQueroContato(contato)}
                aria-label={`Marcar ${contato.email} como não quero contato (bloqueia todo marketing)`}
                title="Revoga todas as finalidades de marketing deste contato (LGPD art. 18)"
              >
                Não quero contato
              </Button>
            )}
          </div>

          <div className="space-y-1.5">
            {FINALIDADES.map((finalidade) => {
              const estado = estadoDe(contato.email, finalidade);
              const status = estado?.status ?? null;
              return (
                <div key={finalidade} className="flex items-center gap-2">
                  <span className="text-[11px] text-foreground/80 w-[170px] flex-shrink-0 flex items-center gap-1">
                    <EstadoIcon status={status} />
                    {FINALIDADE_LABEL[finalidade]}
                  </span>
                  {estado ? (
                    <Badge
                      variant={status === "revogado" ? "destructive" : "secondary"}
                      className="text-[9px] px-1.5 py-0"
                      title={`${BASE_LEGAL_LABEL[estado.base_legal] ?? estado.base_legal} · ${
                        ORIGEM_LABEL[estado.origem] ?? estado.origem
                      } · ${formatarData(estado.decidido_em)}`}
                    >
                      {status === "revogado" ? "Revogado" : "Concedido"}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[9px] px-1.5 py-0 text-muted-foreground">
                      Não registrado
                    </Badge>
                  )}
                  {podeRegistrar && (
                    <div className="flex gap-1 ml-auto">
                      <Button
                        size="sm"
                        variant={status === "concedido" ? "secondary" : "ghost"}
                        className="h-6 px-2 text-[10px]"
                        disabled={registrar.isPending || status === "concedido"}
                        onClick={() => acao(contato, finalidade, "concedido")}
                        aria-label={`Registrar consentimento de ${contato.email} para ${FINALIDADE_LABEL[finalidade]}`}
                      >
                        Conceder
                      </Button>
                      <Button
                        size="sm"
                        variant={status === "revogado" ? "destructive" : "ghost"}
                        className="h-6 px-2 text-[10px]"
                        disabled={registrar.isPending || status === "revogado"}
                        onClick={() => acao(contato, finalidade, "revogado")}
                        aria-label={`Revogar consentimento de ${contato.email} para ${FINALIDADE_LABEL[finalidade]}`}
                      >
                        Revogar
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </motion.div>
      ))}

      {!podeRegistrar && (
        <p className="text-[10px] text-muted-foreground">
          Registro de consentimento é restrito a gestores e administradores da organização.
        </p>
      )}

      <div>
        <p className="text-xs font-medium text-foreground mb-2">Histórico de eventos ({data?.historico.length ?? 0})</p>
        {(data?.historico.length ?? 0) === 0 ? (
          <p className="text-[10px] text-muted-foreground">Nenhum evento registrado para esta empresa.</p>
        ) : (
          <ul className="space-y-1">
            {data!.historico.map((ev) => (
              <li key={ev.id} className="flex items-center gap-2 text-[10px] text-muted-foreground">
                {registrar.isPending && <Loader2 className="h-2.5 w-2.5 animate-spin" />}
                <span className="font-mono truncate max-w-[180px]">{ev.subject_email}</span>
                <span>·</span>
                <span>{FINALIDADE_LABEL[ev.finalidade]}</span>
                <span>·</span>
                <span className={ev.status === "revogado" ? "text-destructive" : "text-success"}>
                  {ev.status === "revogado" ? "revogado" : "concedido"}
                </span>
                <span>·</span>
                <span>{ORIGEM_LABEL[ev.origem] ?? ev.origem}</span>
                <span>·</span>
                <span>{formatarData(ev.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
