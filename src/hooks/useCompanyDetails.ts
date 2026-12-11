import { useQuery } from "@tanstack/react-query";
import { db, getActiveOrgId } from "@/integrations/supabase/withOrg";

export interface CompanyStakeholder {
  id: string;
  full_name: string;
  role: string | null;
  email: string | null;
  linkedin_url: string | null;
  confidence_score: number | null;
}

export interface CompanySignal {
  id: string;
  type: string;
  signal: string;
  strength: string | null;
  details: string | null;
  created_at: string;
}

export interface CompanyTimelineEntry {
  id: string;
  action: string;
  type: string;
  date: string;
  detail: string;
  /** Data ISO do evento. Ordena a timeline e alimenta o agrupamento. */
  iso: string;
}

export interface CompanyDetails {
  contacts: CompanyStakeholder[];
  signals: CompanySignal[];
  timeline: CompanyTimelineEntry[];
  technologies: string[];
}

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });

const moeda = (valor: number | null, moeda: string | null) => {
  if (valor === null) return "sem valor";
  try {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: moeda || "BRL",
      maximumFractionDigits: 0,
    }).format(valor);
  } catch {
    return `${valor}`;
  }
};

/**
 * Busca dados reais da empresa (contatos, sinais, timeline e tech stack)
 * escopados pela organização ativa. Substitui os mocks do modal de detalhes.
 *
 * A timeline é 360: reúne sinais de intenção, disparos de campanha (envio,
 * abertura, clique, resposta, bounce, descadastro), negócios e suas atividades,
 * histórico de score, resposta de NPS e mudança de estágio de ciclo de vida.
 * Antes ela mostrava só criação, enriquecimento e sinais — o histórico de
 * contato com a empresa não aparecia em lugar nenhum da conta.
 */
export function useCompanyDetails(companyId: string | null | undefined, enabled: boolean) {
  const orgId = getActiveOrgId();

  return useQuery<CompanyDetails>({
    queryKey: ["company-details", companyId, orgId],
    enabled: !!companyId && !!orgId && enabled,
    queryFn: async () => {
      const [contactsRes, signalsRes, companyRes, dealsRes, recipientsRes, scoreRes, npsRes] =
        await Promise.all([
          db
            .from("stakeholders")
            .select("id, full_name, role, email, linkedin_url, confidence_score")
            .eq("company_id", companyId!)
            .order("confidence_score", { ascending: false, nullsFirst: false }),
          db
            .from("intent_signals")
            .select("id, type, signal, strength, details, created_at")
            .eq("company_id", companyId!)
            .order("created_at", { ascending: false }),
          db
            .from("companies")
            .select("raw_data, created_at, updated_at, enriched, lifecycle_stage, lifecycle_changed_at")
            .eq("id", companyId!)
            .maybeSingle(),
          db
            .from("deals")
            .select("id, title, value, currency, created_at, closed_at, deleted_at")
            .eq("company_id", companyId!)
            .is("deleted_at", null)
            .order("created_at", { ascending: false }),
          db
            .from("campaign_recipients")
            .select(
              "id, campaign_id, status, sent_at, first_opened_at, first_clicked_at, replied_at, bounced_at, unsubscribed_at",
            )
            .eq("company_id", companyId!)
            .order("created_at", { ascending: false })
            .limit(100),
          db
            .from("company_score_history")
            .select("id, score_anterior, score_novo, origem, created_at")
            .eq("company_id", companyId!)
            .order("created_at", { ascending: false })
            .limit(20),
          db
            .from("satisfaction_responses")
            .select("id, score, comment, responded_at")
            .eq("company_id", companyId!)
            .not("responded_at", "is", null)
            .order("responded_at", { ascending: false })
            .limit(10),
        ]);

      if (contactsRes.error) throw contactsRes.error;
      if (signalsRes.error) throw signalsRes.error;
      if (companyRes.error) throw companyRes.error;

      const contacts = (contactsRes.data ?? []) as CompanyStakeholder[];
      const signals = (signalsRes.data ?? []) as CompanySignal[];
      const deals = dealsRes.data ?? [];

      const timeline: CompanyTimelineEntry[] = [];
      const push = (entry: Omit<CompanyTimelineEntry, "date">) => {
        if (!entry.iso) return;
        timeline.push({ ...entry, date: fmtDate(entry.iso) });
      };

      for (const s of signals) {
        push({
          id: `signal-${s.id}`,
          action: s.signal,
          type: "signal",
          iso: s.created_at,
          detail: s.details ?? s.type,
        });
      }

      // Nome da campanha para dar contexto ao disparo. Uma consulta só, com os
      // ids já presentes nos destinatários desta empresa.
      const campaignIds = Array.from(
        new Set((recipientsRes.data ?? []).map((r) => r.campaign_id).filter((id): id is string => !!id)),
      );
      const campaignNames = new Map<string, string>();
      if (campaignIds.length > 0) {
        const campanhasRes = await db.from("campaigns").select("id, name").in("id", campaignIds);
        for (const c of campanhasRes.data ?? []) campaignNames.set(c.id, c.name);
      }

      const nomeDaCampanha = (campaignId: string | null) =>
        (campaignId && campaignNames.get(campaignId)) || "campanha";

      for (const r of recipientsRes.data ?? []) {
        const campanha = nomeDaCampanha(r.campaign_id);
        if (r.sent_at) {
          push({
            id: `sent-${r.id}`,
            action: "E-mail enviado",
            type: "outreach",
            iso: r.sent_at,
            detail: `Disparo da campanha ${campanha}`,
          });
        }
        if (r.first_opened_at) {
          push({
            id: `open-${r.id}`,
            action: "E-mail aberto",
            type: "engagement",
            iso: r.first_opened_at,
            detail: `Primeira abertura · ${campanha}`,
          });
        }
        if (r.first_clicked_at) {
          push({
            id: `click-${r.id}`,
            action: "Link clicado",
            type: "engagement",
            iso: r.first_clicked_at,
            detail: `Primeiro clique · ${campanha}`,
          });
        }
        if (r.replied_at) {
          push({
            id: `reply-${r.id}`,
            action: "Respondeu a campanha",
            type: "engagement",
            iso: r.replied_at,
            detail: campanha,
          });
        }
        if (r.bounced_at) {
          push({
            id: `bounce-${r.id}`,
            action: "E-mail retornou (bounce)",
            type: "outreach",
            iso: r.bounced_at,
            detail: campanha,
          });
        }
        if (r.unsubscribed_at) {
          push({
            id: `unsub-${r.id}`,
            action: "Descadastrou-se",
            type: "signal",
            iso: r.unsubscribed_at,
            detail: campanha,
          });
        }
      }

      for (const d of deals) {
        push({
          id: `deal-${d.id}`,
          action: "Negócio criado",
          type: "qualification",
          iso: d.created_at,
          detail: `${d.title} · ${moeda(d.value, d.currency)}`,
        });
        if (d.closed_at) {
          push({
            id: `deal-closed-${d.id}`,
            action: "Negócio fechado",
            type: "qualification",
            iso: d.closed_at,
            detail: `${d.title} · ${moeda(d.value, d.currency)}`,
          });
        }
      }

      const dealIds = deals.map((d) => d.id);
      if (dealIds.length > 0) {
        const atividadesRes = await db
          .from("deal_activities")
          .select("id, type, title, content, created_at")
          .in("deal_id", dealIds)
          .order("created_at", { ascending: false })
          .limit(60);
        for (const a of atividadesRes.data ?? []) {
          push({
            id: `activity-${a.id}`,
            action: a.title || a.type,
            type: a.type === "email" || a.type === "call" ? "outreach" : "qualification",
            iso: a.created_at,
            detail: a.content ?? a.type,
          });
        }
      }

      for (const h of scoreRes.data ?? []) {
        push({
          id: `score-${h.id}`,
          action: `Score ${h.score_anterior ?? "—"} → ${h.score_novo ?? "—"}`,
          type: "qualification",
          iso: h.created_at,
          detail: h.origem ?? "recalculo de score",
        });
      }

      for (const n of npsRes.data ?? []) {
        push({
          id: `nps-${n.id}`,
          action: `NPS ${n.score ?? "—"}`,
          type: "engagement",
          iso: n.responded_at ?? "",
          detail: n.comment ?? "Resposta de satisfação",
        });
      }

      const empresa = companyRes.data;
      if (empresa?.lifecycle_stage && empresa.lifecycle_changed_at) {
        push({
          id: "lifecycle",
          action: `Estágio de ciclo de vida: ${empresa.lifecycle_stage}`,
          type: "qualification",
          iso: empresa.lifecycle_changed_at,
          detail: "Classificação automática da conta",
        });
      }

      const rawData = (empresa?.raw_data ?? {}) as Record<string, unknown>;

      if (empresa?.enriched) {
        // O enriquecimento não guarda timestamp próprio: a última atualização do
        // registro é a melhor aproximação disponível.
        push({
          id: "enrichment",
          action: "Empresa enriquecida",
          type: "enrichment",
          iso: empresa.updated_at ?? empresa.created_at,
          detail: `${contacts.length} contato(s) encontrado(s)`,
        });
      }

      if (empresa?.created_at) {
        push({
          id: "created",
          action: "Empresa adicionada",
          type: "discovery",
          iso: empresa.created_at,
          detail: "Registro criado no LUX IA",
        });
      }

      timeline.sort((a, b) => (a.iso < b.iso ? 1 : a.iso > b.iso ? -1 : 0));

      // Tech stack via raw_data.technologies quando disponível.
      const rawTech = rawData["technologies"];
      const technologies = Array.isArray(rawTech)
        ? (rawTech.filter((t) => typeof t === "string") as string[])
        : [];

      return { contacts, signals, timeline: timeline.slice(0, 80), technologies };
    },
  });
}
