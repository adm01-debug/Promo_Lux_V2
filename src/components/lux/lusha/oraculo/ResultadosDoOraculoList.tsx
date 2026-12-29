import type { PushCrmResultItem } from "@/hooks/useOracleV2";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Inbox } from "lucide-react";
import type { OracleContact } from "@/components/lux/lusha/oraculo/types";

export function ResultsList({
  contacts,
  isLoading,
  onEnrichOne,
  enrichingContactIds,
  onPushOne,
  pushingContactIds,
  crmPronto,
  pushResultByContact,
}: {
  contacts: OracleContact[];
  isLoading: boolean;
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
  if (contacts.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 flex flex-col items-center gap-2 text-center text-sm text-muted-foreground">
          <Inbox className="h-8 w-8 opacity-50" />
          <p className="font-medium text-foreground">Nenhum decisor nesta sessão</p>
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
        <CardTitle className="text-base">Decisores encontrados ({contacts.length})</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {contacts.map((c) => (
          <ContactRow
            key={c.id}
            contact={c}
            onEnrich={() => onEnrichOne(c.id)}
            isEnriching={enrichingContactIds.has(c.id) || c.enrichment_status === "enriching"}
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
