import { useQuery } from "@tanstack/react-query";
import { db, getActiveOrgId } from "@/integrations/supabase/withOrg";
import { montarTimeline, type CompanyTimelineEntry } from "@/lib/companyTimeline";
import { detalhesDeExemplo } from "@/lib/demoCompanyDetails";

export type { CompanyTimelineEntry };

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

export interface CompanyDetails {
  contacts: CompanyStakeholder[];
  signals: CompanySignal[];
  timeline: CompanyTimelineEntry[];
  technologies: string[];
}

/**
 * Busca dados reais da empresa (contatos, sinais, timeline e tech stack)
 * escopados pela organização ativa. Substitui os mocks do modal de detalhes.
 *
 * Em modo demonstração não existe organização logada e a consulta ficaria
 * desabilitada, deixando as abas vazias; nesse caso devolve o exemplo de
 * `detalhesDeExemplo` para a posição da empresa em `demoIndex`.
 */
export function useCompanyDetails(
  companyId: string | null | undefined,
  enabled: boolean,
  demo?: { ativo: boolean; indice: number },
) {
  const orgId = getActiveOrgId();
  const demoAtivo = !!demo?.ativo;

  return useQuery<CompanyDetails>({
    queryKey: ["company-details", companyId, orgId, demoAtivo],
    enabled: !!companyId && enabled && (demoAtivo || !!orgId),
    // O `queryFn` do modo demonstração tem de ser UM só: duas chaves `queryFn`
    // no mesmo objeto fazem a última vencer, e a consulta real rodava em demo
    // (sem organização ativa, `withOrg` lançava MissingOrgContextError).
    queryFn: async () => {
      if (demoAtivo) return detalhesDeExemplo(demo?.indice ?? 0);
      const [contactsRes, signalsRes, companyRes, dealsRes, recipientsRes] = await Promise.all([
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
          .select("raw_data, created_at, enriched, lifecycle_stage, lifecycle_changed_at")
          .eq("id", companyId!)
          .maybeSingle(),
        db
          .from("deals")
          .select("id, title, created_at, closed_at, value, currency")
          .eq("company_id", companyId!)
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
          .limit(40),
        db
          .from("campaign_recipients")
          .select("id, campaign_id")
          .eq("company_id", companyId!)
          .limit(200),
      ]);

      if (contactsRes.error) throw contactsRes.error;
      if (signalsRes.error) throw signalsRes.error;

      const contacts = (contactsRes.data ?? []) as CompanyStakeholder[];
      const signals = (signalsRes.data ?? []) as CompanySignal[];

      type NegocioTimeline = { id: string; title: string | null; created_at: string; closed_at: string | null; value: number | null; currency: string | null };
      const deals = (dealsRes.data ?? []) as NegocioTimeline[];
      const dealIds = deals.map((d) => d.id);
      const recipients = (recipientsRes.data ?? []) as { id: string; campaign_id: string | null }[];
      const recipientIds = recipients.map((r) => r.id);

      // Negócios, tarefas e eventos de campanha são complementares: se uma
      // dessas consultas falhar (RLS, tabela vazia), a timeline ainda aparece
      // com o que existe — por isso aqui não se lança erro.
      const [activitiesRes, tasksRes, eventsRes, scoresRes, npsRes] = await Promise.all([
        dealIds.length
          ? db.from("deal_activities").select("id, title, content, type, created_at").in("deal_id", dealIds).order("created_at", { ascending: false }).limit(40)
          : Promise.resolve({ data: [] as { id: string; title: string | null; content: string | null; type: string | null; created_at: string }[] }),
        dealIds.length
          ? db.from("deal_tasks").select("id, title, description, due_at, completed, created_at").in("deal_id", dealIds).order("created_at", { ascending: false }).limit(40)
          : Promise.resolve({ data: [] as { id: string; title: string; description: string | null; due_at: string | null; completed: boolean; created_at: string }[] }),
        recipientIds.length
          ? db.from("campaign_events").select("id, event_type, occurred_at, url, recipient_id").in("recipient_id", recipientIds).order("occurred_at", { ascending: false }).limit(60)
          : Promise.resolve({ data: [] as { id: string; event_type: string; occurred_at: string; url: string | null }[] }),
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

      // Nome da campanha de cada evento: sem isso a timeline dizia apenas "Campanha de
      // e-mail" e nao dava para saber de qual campanha veio o clique ou a resposta.
      const campanhasPorDestinatario = new Map(recipients.map((r) => [r.id, r.campaign_id] as const));
      const campaignIds = Array.from(new Set(recipients.map((r) => r.campaign_id).filter((id): id is string => !!id)));
      const campanhasRes = campaignIds.length
        ? await db.from("campaigns").select("id, name").in("id", campaignIds)
        : { data: [] as { id: string; name: string }[] };
      const nomesDeCampanha = new Map(((campanhasRes.data ?? []) as { id: string; name: string }[]).map((c) => [c.id, c.name]));
      const nomeDaCampanhaDe = (recipientId: string) => {
        const campaignId = campanhasPorDestinatario.get(recipientId);
        return (campaignId && nomesDeCampanha.get(campaignId)) || null;
      };

      const timeline = montarTimeline({
        sinais: signals,
        negocios: deals.map((n) => ({ ...n, valor: n.value, moeda: n.currency })),
        atividades: (activitiesRes.data ?? []) as { id: string; title: string | null; content: string | null; type: string | null; created_at: string }[],
        tarefas: (tasksRes.data ?? []) as { id: string; title: string; description: string | null; due_at: string | null; completed: boolean; created_at: string }[],
        eventos: (
          (eventsRes.data ?? []) as { id: string; event_type: string; occurred_at: string; url: string | null; recipient_id: string }[]
        ).map((e) => ({ ...e, campanha: nomeDaCampanhaDe(e.recipient_id), etapa: null })),
        scores: (scoresRes.data ?? []) as { id: string; score_anterior: number | null; score_novo: number | null; origem: string | null; created_at: string }[],
        nps: (npsRes.data ?? []) as { id: string; score: number | null; comment: string | null; responded_at: string | null }[],
        ciclo: {
          estagio: (companyRes.data?.lifecycle_stage as string | null) ?? null,
          em: (companyRes.data?.lifecycle_changed_at as string | null) ?? null,
        },
        criadaEm: (companyRes.data?.created_at as string | null) ?? null,
        enriquecida: !!companyRes.data?.enriched,
        contatos: contacts.length,
      });

      const rawData = (companyRes.data?.raw_data ?? {}) as Record<string, unknown>;

      // Tech stack via raw_data.technologies quando disponível.
      const rawTech = rawData["technologies"];
      const technologies = Array.isArray(rawTech)
        ? (rawTech.filter((t) => typeof t === "string") as string[])
        : [];

      return { contacts, signals, timeline, technologies };
    },
  });
}
