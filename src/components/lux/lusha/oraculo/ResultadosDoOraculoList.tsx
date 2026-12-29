import type { PushCrmResultItem } from "@/hooks/useOracleV2";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Inbox, Loader2, Mail, Phone, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { OracleContact } from "@/components/lux/lusha/oraculo/types";
import { DataError } from "@/components/lux/DataError";
import { EmailVerifyBadge } from "../EmailVerifyBadge";

export function ResultsList({
  contacts,
  isLoading,
  error,
  onRetry,
  onEnrichOne,
  enrichingContactIds,
  onPushOne,
  pushingContactIds,
  crmPronto,
  pushResultByContact,
}: {
  contacts: OracleContact[];
  isLoading: boolean;
  error?: Error | null;
  onRetry?: () => void;
  onEnrichOne: (id: string) => void;
  enrichingContactIds: Set<string>;
  onPushOne: (id: string) => void;
  pushingContactIds: Set<string>;
  crmPronto: boolean;
  pushResultByContact: Map<string, PushCrmResultItem>;
}) {
  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-6 space-y-2" aria-busy="true">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-md" />
          ))}
        </CardContent>
      </Card>
    );
  }
  // Sem este ramo, falha de leitura cai no vazio abaixo e o operador conclui que
  // a busca nao achou decisor em vez de ver que a consulta falhou. So vale com a
  // lista vazia: a query repete a cada 5s e uma falha de um poll nao pode apagar
  // da tela os decisores ja carregados.
  if (error && contacts.length === 0) {
    return (
      <Card>
        <CardContent className="py-6">
          <DataError
            message={`Falha ao carregar os decisores desta busca: ${error.message}`}
            onRetry={onRetry}
          />
        </CardContent>
      </Card>
    );
  }
  if (contacts.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 flex flex-col items-center gap-2 text-center text-sm text-muted-foreground">
          <Inbox className="h-8 w-8 opacity-50" />
          <p className="font-medium text-foreground">
            Nenhum decisor nesta sessão
          </p>
          <p className="text-xs">
            Tente outra empresa ou adicione mais departamentos à busca.
          </p>
        </CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          Decisores encontrados ({contacts.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {contacts.map((c) => (
          <ContactRow
            key={c.id}
            contact={c}
            onEnrich={() => onEnrichOne(c.id)}
            isEnriching={
              enrichingContactIds.has(c.id) ||
              c.enrichment_status === "enriching"
            }
            onPush={() => onPushOne(c.id)}
            isPushing={pushingContactIds.has(c.id)}
            crmPronto={crmPronto}
            pushResult={pushResultByContact.get(c.id) ?? null}
          />
        ))}
      </CardContent>
    </Card>
  );
}

export function ContactRow({
  contact,
  onEnrich,
  isEnriching,
  onPush,
  isPushing,
  crmPronto,
  pushResult,
}: {
  contact: OracleContact;
  onEnrich: () => void;
  isEnriching: boolean;
  onPush: () => void;
  isPushing: boolean;
  crmPronto: boolean;
  pushResult: PushCrmResultItem | null;
}) {
  const status = contact.enrichment_status;
  const revealed = !!contact.email || !!contact.phone_formatted;
  return (
    <div className="flex flex-col gap-1 rounded-md border px-3 py-2 hover:bg-muted/50">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[200px]">
          <p className="font-medium text-sm">{contact.full_name}</p>
          <p className="text-xs text-muted-foreground">
            {contact.job_title ?? "—"}
            {contact.department_en && <> · {contact.department_en}</>}
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          {!contact.email && (
            <EmailVerifyBadge
              email=""
              contactId={contact.id}
              podePermutar
              className="ml-1"
            />
          )}
          {contact.email && (
            <span className="flex items-center gap-1 text-foreground">
              <Mail className="h-3 w-3" /> {contact.email}
              <EmailVerifyBadge
                email={contact.email}
                contactId={contact.id}
                className="ml-1"
              />
            </span>
          )}
          {contact.phone_formatted && (
            <span className="flex items-center gap-1 text-foreground">
              <Phone className="h-3 w-3" /> {contact.phone_formatted}
            </span>
          )}
        </div>
        <StatusBadge status={status} error={contact.last_error} />
        {!revealed && status !== "enriching" && (
          <Button
            size="sm"
            variant="outline"
            onClick={onEnrich}
            disabled={isEnriching}
          >
            {isEnriching ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              "Revelar"
            )}
          </Button>
        )}
        {contact.enrichment_status === "enriched" &&
          !contact.crm_contact_id &&
          !contact.bitrix_contact_id && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span tabIndex={crmPronto ? -1 : 0}>
                  <Button
                    size="sm"
                    onClick={onPush}
                    disabled={isPushing || !crmPronto}
                  >
                    {isPushing ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      "Enviar ao funil"
                    )}
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs text-xs">
                {crmPronto
                  ? "Cadastra este contato e abre um negócio na primeira etapa do funil."
                  : "Envio bloqueado. Sua conta precisa estar ligada a uma organiza??o."}
              </TooltipContent>
            </Tooltip>
          )}
        {contact.crm_card_id && (
          <a
            href="/?view=deals"
            className="flex items-center gap-1 text-xs text-primary hover:underline"
            title="Abrir o funil de negócios"
          >
            <ExternalLink className="h-3 w-3" /> ver no funil
          </a>
        )}
        {contact.card_stage && (
          <span className="text-[10px] text-muted-foreground">
            etapa: {contact.card_stage}
          </span>
        )}
      </div>
      {pushResult && <PushResultLine result={pushResult} />}
    </div>
  );
}

export function PushResultLine({ result }: { result: PushCrmResultItem }) {
  const map: Record<
    PushCrmResultItem["status"],
    { label: string; className: string }
  > = {
    sent_to_crm: {
      label: "Enviado ao funil e negocio aberto",
      className: "text-success-text dark:text-success-text",
    },
    crm_duplicate: {
      label: `Ja existia no funil${result.matched_by ? ` - casou por ${result.matched_by}` : ""}`,
      className: "text-muted-foreground",
    },
    error_crm: {
      label: `Erro no envio ao funil - ${result.error ?? "sem detalhe"}`,
      className: "text-destructive",
    },
  };
  const info = map[result.status];
  return <p className={cn("text-xs pl-1", info.className)}>{info.label}</p>;
}

export function StatusBadge({
  status,
  error,
}: {
  status: string | null;
  error: string | null;
}) {
  const info = (status ? STATUS_INFO[status] : null) ?? {
    label: status ?? "—",
    variant: "outline" as const,
    explanation: "Status desconhecido.",
  };
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge variant={info.variant} className="text-[10px] cursor-help">
          {info.label}
        </Badge>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-xs text-xs">
        <p className="font-medium mb-1">{info.label}</p>
        <p className="text-muted-foreground">{info.explanation}</p>
        {error && (
          <p className="mt-1 pt-1 border-t border-border/40">
            <span className="font-medium">Detalhe:</span> {error}
          </p>
        )}
      </TooltipContent>
    </Tooltip>
  );
}

const STATUS_INFO: Record<
  string,
  {
    label: string;
    variant: "default" | "secondary" | "destructive" | "outline";
    explanation: string;
  }
> = {
  pending_enrichment: {
    label: "pendente",
    variant: "outline",
    explanation:
      "Decisor encontrado na Lusha. Ainda não foi enviado ao LeadContact para revelar e-mail/telefone.",
  },
  enriching: {
    label: "enriquecendo…",
    variant: "secondary",
    explanation:
      "LeadContact está processando este contato agora. Aguarde alguns segundos.",
  },
  enriched: {
    label: "enriquecido",
    variant: "default",
    explanation:
      "E-mail e/ou telefone revelados. Pronto para enviar ao funil de negocios.",
  },
  not_found: {
    label: "sem dado",
    variant: "secondary",
    explanation:
      "Este contato foi PULADO porque o LeadContact não retornou nem e-mail nem telefone — sem esses dados ele n?o entra no funil. Você pode tentar Revelar novamente mais tarde.",
  },
  error_auth: {
    label: "cookie inválido",
    variant: "destructive",
    explanation:
      "O cookie salvo no Vault expirou ou foi invalidado. Atualize o cookie e tente novamente.",
  },
  error_rate_limit: {
    label: "rate limit",
    variant: "destructive",
    explanation:
      "Muitas chamadas em pouco tempo. Aguarde alguns minutos antes de tentar de novo.",
  },
  error_other: {
    label: "erro",
    variant: "destructive",
    explanation:
      "Erro não classificado no enriquecimento. Consulte a mensagem detalhada.",
  },
  same_session_dedup: {
    label: "duplicado",
    variant: "outline",
    explanation:
      "Contato duplicado dentro desta mesma busca — ignorado para não gerar cadastro repetido.",
  },
  pushing_bitrix: {
    label: "enviando ao Bitrix?",
    variant: "secondary",
    explanation:
      "Envio para o Bitrix em andamento (registro anterior a migracao para o funil proprio).",
  },
  sent_to_bitrix: {
    label: "no Bitrix (antigo)",
    variant: "outline",
    explanation:
      "Contato cadastrado no Bitrix antes de o funil proprio assumir. O card antigo continua acessivel.",
  },
  bitrix_duplicate: {
    label: "ja existia no Bitrix (antigo)",
    variant: "outline",
    explanation:
      "O Bitrix ja tinha esse contato. Registro anterior a migracao para o funil proprio.",
  },
  error_bitrix: {
    label: "erro no Bitrix (antigo)",
    variant: "destructive",
    explanation:
      "O Bitrix rejeitou o cadastro em um envio anterior. Reenvie pelo funil proprio.",
  },
  pushing_crm: {
    label: "enviando ao funil?",
    variant: "secondary",
    explanation: "Envio para o funil de negocios em andamento.",
  },
  sent_to_crm: {
    label: "no funil",
    variant: "default",
    explanation:
      "Contato cadastrado e negocio aberto no funil. Clique em 'ver no funil' para abrir.",
  },
  crm_duplicate: {
    label: "ja existia no funil",
    variant: "outline",
    explanation:
      "O funil ja tinha esse contato (mesmo e-mail, telefone ou LinkedIn). Vinculamos ao contato existente em vez de duplicar.",
  },
  error_crm: {
    label: "erro no funil",
    variant: "destructive",
    explanation:
      "O envio ao funil falhou. Veja a mensagem para o motivo exato.",
  },
};
