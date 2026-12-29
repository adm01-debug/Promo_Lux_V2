import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/auth-context";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  useOraclePreflight,
  useOracleSearchDecisors,
  useOracleEnrichContact,
  useOraclePushCrm,
  useCrmPull,
  type PushCrmResultItem,
} from "@/hooks/useOracleV2";

import { useActiveOrganization } from "@/hooks/useOrganizations";
import type { OracleContact } from "@/components/lux/lusha/oraculo/types";
import { BuscaDeDecisoresCard } from "@/components/lux/lusha/oraculo/BuscaDeDecisoresCard";
import { ResultsList } from "@/components/lux/lusha/oraculo/ResultadosDoOraculoList";
import { VaultHealthBanner } from "@/components/lux/lusha/oraculo/VaultHealthBanner";
import { PushProgressBar } from "@/components/lux/lusha/oraculo/PushProgressBar";
import { PushResultSummary } from "@/components/lux/lusha/oraculo/PushResultSummary";
import { CopyIdButton } from "@/components/lux/lusha/oraculo/CopyIdButton";

// ============================================================================
// Oracle v2 Panel — busca decisores + enriquece contatos
// Sem crédito Lusha pago. Cookies vêm do vault self-hosted.
// ============================================================================


export function OracleV2Panel() {
  const { user } = useAuth();
  const { activeOrg } = useActiveOrganization();
  const preflight = useOraclePreflight();
  const search = useOracleSearchDecisors();
  const enrich = useOracleEnrichContact();
  const pushCrm = useOraclePushCrm();
  const pullCrm = useCrmPull();


  const [companyName, setCompanyName] = useState("");
  const [selectedDepts, setSelectedDepts] = useState<Set<string>>(new Set());
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [crmCompanyId, setCrmCompanyId] = useState("");
  const [pushConfirm, setPushConfirm] = useState<
    | { kind: "all"; ids: string[] }
    | { kind: "one"; id: string; name: string }
    | null
  >(null);


  const toggleDept = (d: string) => {
    setSelectedDepts((s) => {
      const next = new Set(s);
      if (next.has(d)) next.delete(d); else next.add(d);
      return next;
    });
  };

  // Contatos da sessão atual, com realtime via refetch a cada 5s
  const contactsQuery = useQuery({
    queryKey: ["oracle", "contacts", sessionId],
    enabled: !!sessionId,
    refetchInterval: pushCrm.isPending || enrich.isPending ? 1500 : 5000,
    queryFn: async (): Promise<OracleContact[]> => {
      const { data, error } = await supabase
        .from("lusha_contacts")
        .select("id, full_name, job_title, department_en, linkedin_url, email, phone_formatted, enrichment_status, last_error, bitrix_contact_id, crm_contact_id, crm_card_id, card_stage")
        .eq("session_id", sessionId!)
        .order("created_at", { ascending: true });
      if (error) throw error;
      // crm_* vem da migration 20261221210000; os tipos gerados so sao atualizados apos o DDL.
      return (data ?? []) as unknown as OracleContact[];
    },
  });

  const contacts = useMemo(() => contactsQuery.data ?? [], [contactsQuery.data]);
  const pendingIds = useMemo(
    () => contacts.filter((c) => c.enrichment_status === "pending_enrichment").map((c) => c.id),
    [contacts],
  );
  const enrichedIds = useMemo(
    () =>
      contacts
        .filter((c) => c.enrichment_status === "enriched" && !c.crm_contact_id && !c.bitrix_contact_id)
        .map((c) => c.id),
    [contacts],
  );
  const pushResult = pushCrm.data ?? null;
  const pushResultByContact = useMemo(() => {
    const map = new Map<string, PushCrmResultItem>();
    pushResult?.results.forEach((r) => map.set(r.contact_id, r));
    return map;
  }, [pushResult]);
  // O funil e interno: nao falta destino para preencher. A empresa e opcional
  // (vazia = o backend casa pelo dominio do e-mail do decisor).
  const crmPronto = !!activeOrg?.organization_id;

  const handleSearch = () => {
    if (!activeOrg?.organization_id || !user) return;
    search.mutate(
      {
        company_name: companyName.trim(),
        departments: Array.from(selectedDepts),
        organization_id: activeOrg!.organization_id,
      },
      {
        onSuccess: (res) => setSessionId(res.session_id),
      },
    );
  };

  const handleEnrichAll = () => {
    if (pendingIds.length === 0) return;
    enrich.mutate({ contact_ids: pendingIds.slice(0, 50) });
  };

  const handleEnrichOne = (id: string) => {
    enrich.mutate({ contact_ids: [id] });
  };

  const handlePushAll = () => {
    if (enrichedIds.length === 0 || !crmPronto) return;
    setPushConfirm({ kind: "all", ids: enrichedIds.slice(0, 50) });
  };

  const handlePushOne = (id: string) => {
    if (!crmPronto) return;
    const contato = contacts.find((c) => c.id === id);
    setPushConfirm({ kind: "one", id, name: contato?.full_name ?? "este contato" });
  };

  const confirmPush = () => {
    if (!pushConfirm || !crmPronto) return;
    const ids = pushConfirm.kind === "all" ? pushConfirm.ids : [pushConfirm.id];
    pushCrm.mutate({
      contact_ids: ids,
      crm_company_id: crmCompanyId.trim() || undefined,
    });
    setPushConfirm(null);
  };

  // Traz de volta o que a equipe mudou no funil nos contatos desta busca.
  const handlePull = () => {
    if (!crmPronto || contacts.length === 0) return;
    pullCrm.mutate({ contact_ids: contacts.map((c) => c.id), limite: 50 });
  };


  const canSearch =
    companyName.trim().length >= 2 && selectedDepts.size > 0 && !!activeOrg?.organization_id && !search.isPending;

  return (
    <div className="space-y-6">
      <VaultHealthBanner data={preflight.data} isLoading={preflight.isLoading} />

      <BuscaDeDecisoresCard
        companyName={companyName}
        setCompanyName={setCompanyName}
        selectedDepts={selectedDepts}
        toggleDept={toggleDept}
        crmCompanyId={crmCompanyId}
        setCrmCompanyId={setCrmCompanyId}
        searchPending={search.isPending}
        canSearch={canSearch}
        onSearch={handleSearch}
        pendingCount={pendingIds.length}
        enrichPending={enrich.isPending}
        onEnrichAll={handleEnrichAll}
        enrichedCount={enrichedIds.length}
        pushPending={pushCrm.isPending}
        onPushAll={handlePushAll}
        contactCount={contacts.length}
        pullPending={pullCrm.isPending}
        onPull={handlePull}
        crmPronto={crmPronto}
      />


      {pushCrm.isPending && pushCrm.variables?.contact_ids && (
        <PushProgressBar
          batchIds={pushCrm.variables.contact_ids}
          contacts={contacts}
        />
      )}

      {pushResult && <PushResultSummary result={pushResult} />}

      {sessionId && (
        <ResultsList
          contacts={contacts}
          isLoading={contactsQuery.isLoading}
          error={contactsQuery.error}
          onRetry={() => contactsQuery.refetch()}
          onEnrichOne={handleEnrichOne}
          enrichingContactIds={enrich.isPending ? new Set(enrich.variables?.contact_ids ?? []) : new Set()}
          onPushOne={handlePushOne}
          pushingContactIds={pushCrm.isPending ? new Set(pushCrm.variables?.contact_ids ?? []) : new Set()}
          crmPronto={crmPronto}
          pushResultByContact={pushResultByContact}
        />
      )}

      <AlertDialog
        open={pushConfirm !== null}
        onOpenChange={(open) => {
          if (!open) setPushConfirm(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar envio ao funil</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm">
                {pushConfirm?.kind === "all" ? (
                  <p>
                    Você vai enviar <strong>{pushConfirm.ids.length} contato(s)</strong> enriquecido(s)
                    ao funil do LUX. Cada um vira um contato e um negocio aberto na primeira etapa do funil.
                  </p>
                ) : pushConfirm?.kind === "one" ? (
                  <p>
                    Você vai cadastrar <strong>{pushConfirm.name}</strong> como contato e abrir um negócio no funil.
                  </p>
                ) : null}
                <ul className="text-xs text-muted-foreground list-disc pl-4">
                  <li>
                    Empresa: <strong>{crmCompanyId.trim() || "definida pelo domínio do e-mail"}</strong>
                  </li>
                </ul>
                {pushCrm.data?.correlation_id && (
                  <div className="flex items-center gap-2 rounded-md border border-dashed px-2 py-1.5">
                    <span className="text-[10px] text-muted-foreground">Último envio:</span>
                    <code className="text-[10px] font-mono truncate flex-1">{pushCrm.data.correlation_id}</code>
                    <CopyIdButton value={pushCrm.data.correlation_id} />
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmPush}>
              Confirmar envio
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
