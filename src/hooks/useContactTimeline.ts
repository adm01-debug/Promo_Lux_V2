import { useQuery } from "@tanstack/react-query";
import { db, getActiveOrgId } from "@/integrations/supabase/withOrg";
import {
  montarTimelineDoContato,
  type FonteTimelineContato,
} from "@/lib/contactTimeline";
import type { CompanyTimelineEntry } from "@/lib/companyTimeline";

export interface HistoricoDoContato {
  timeline: CompanyTimelineEntry[];
  /** Negócios em que este contato é o decisor. */
  negocios: number;
  /** Consentimento vigente por finalidade (último evento de cada uma). */
  consentimentos: { finalidade: string; status: string; em: string | null }[];
}

const VAZIO: HistoricoDoContato = {
  timeline: [],
  negocios: 0,
  consentimentos: [],
};

/**
 * Histórico do decisor (G02-B3): campanhas, negócios e atividades com ele,
 * toques de LinkedIn e consentimento numa lista só. Nenhuma tabela nova — todas
 * as fontes já existiam. Só roda quando o cartão está aberto (`enabled`).
 */
export function useContactTimeline(
  stakeholder: { id: string; email?: string | null } | null | undefined,
  enabled: boolean,
) {
  const orgId = getActiveOrgId();
  const stakeholderId = stakeholder?.id ?? null;
  const email = stakeholder?.email?.trim().toLowerCase() || null;

  return useQuery<HistoricoDoContato>({
    queryKey: ["contact-timeline", stakeholderId, email, orgId],
    enabled: !!stakeholderId && enabled && !!orgId,
    queryFn: async () => {
      const [stakeholderRes, dealsRes] = await Promise.all([
        db
          .from("stakeholders")
          .select("id, created_at")
          .eq("id", stakeholderId!)
          .maybeSingle(),
        db
          .from("deals")
          .select("id, title, created_at, closed_at")
          .eq("stakeholder_id", stakeholderId!)
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
          .limit(20),
      ]);
      if (stakeholderRes.error) throw stakeholderRes.error;

      const negocios = (dealsRes.data ?? []) as NonNullable<
        FonteTimelineContato["negocios"]
      >;
      const dealIds = negocios.map((n) => n.id);

      const [recipientsRes, activitiesRes, consentRes] = await Promise.all([
        db
          .from("campaign_recipients")
          .select("id, campaign_id")
          .eq("stakeholder_id", stakeholderId!)
          .limit(200),
        dealIds.length
          ? db
              .from("deal_activities")
              .select("id, title, content, type, created_at, deal_id")
              .in("deal_id", dealIds)
              .order("created_at", { ascending: false })
              .limit(60)
          : Promise.resolve({
              data: [] as NonNullable<FonteTimelineContato["atividades"]>,
            }),
        email
          ? db
              .from("consent_records")
              .select("id, finalidade, status, created_at")
              .eq("subject_email", email)
              .order("created_at", { ascending: false })
              .limit(40)
          : Promise.resolve({
              data: [] as NonNullable<FonteTimelineContato["consentimentos"]>,
            }),
      ]);

      const recipients = (recipientsRes.data ?? []) as {
        id: string;
        campaign_id: string | null;
      }[];
      const recipientIds = recipients.map((r) => r.id);

      const [eventsRes, campanhasRes] = await Promise.all([
        recipientIds.length
          ? db
              .from("campaign_events")
              .select("id, event_type, occurred_at, url, recipient_id")
              .in("recipient_id", recipientIds)
              .order("occurred_at", { ascending: false })
              .limit(60)
          : Promise.resolve({
              data: [] as {
                id: string;
                event_type: string;
                occurred_at: string;
                url: string | null;
                recipient_id: string;
              }[],
            }),
        (() => {
          const ids = Array.from(
            new Set(
              recipients
                .map((r) => r.campaign_id)
                .filter((id): id is string => !!id),
            ),
          );
          return ids.length
            ? db.from("campaigns").select("id, name").in("id", ids)
            : Promise.resolve({ data: [] as { id: string; name: string }[] });
        })(),
      ]);

      const campanhaDoDestinatario = new Map(
        recipients.map((r) => [r.id, r.campaign_id] as const),
      );
      const nomeDaCampanha = new Map(
        ((campanhasRes.data ?? []) as { id: string; name: string }[]).map(
          (c) => [c.id, c.name] as const,
        ),
      );

      const eventos = (
        (eventsRes.data ?? []) as {
          id: string;
          event_type: string;
          occurred_at: string;
          url: string | null;
          recipient_id: string;
        }[]
      ).map((e) => {
        const campaignId = campanhaDoDestinatario.get(e.recipient_id);
        return {
          ...e,
          campanha: (campaignId && nomeDaCampanha.get(campaignId)) || null,
        };
      });

      const consentimentos = (consentRes.data ?? []) as NonNullable<
        FonteTimelineContato["consentimentos"]
      >;

      // Estado vigente = evento mais recente de cada finalidade (log append-only).
      const vistos = new Set<string>();
      const vigentes: HistoricoDoContato["consentimentos"] = [];
      for (const c of consentimentos) {
        if (vistos.has(c.finalidade)) continue;
        vistos.add(c.finalidade);
        vigentes.push({
          finalidade: c.finalidade,
          status: c.status,
          em: c.created_at,
        });
      }

      const timeline = montarTimelineDoContato({
        eventos,
        negocios,
        atividades: (activitiesRes.data ?? []) as NonNullable<
          FonteTimelineContato["atividades"]
        >,
        consentimentos,
        criadoEm: (stakeholderRes.data?.created_at as string | null) ?? null,
      });

      return {
        timeline,
        negocios: negocios.length,
        consentimentos: vigentes,
      } satisfies HistoricoDoContato;
    },
    placeholderData: VAZIO,
    staleTime: 60_000,
  });
}
