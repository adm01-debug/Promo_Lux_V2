import { useQuery } from "@tanstack/react-query";
import { db, getActiveOrgId } from "@/integrations/supabase/withOrg";
import {
  montarTimelineContato,
  resumoDoContato,
  type CompanyTimelineEntry,
  type FonteTimelineContato,
} from "@/lib/contactTimeline";

export type { CompanyTimelineEntry };

export interface ContatoTimeline {
  timeline: CompanyTimelineEntry[];
  resumo: ReturnType<typeof resumoDoContato>;
}

/**
 * Histórico do decisor (E100 / G02-B3): campanhas que recebeu, negócios em que
 * é o contato principal, atividades desses negócios e consentimento de LGPD.
 *
 * Escopado pela organização ativa como o resto do app. As fontes são
 * complementares de propósito: se a campanha falhar (RLS, tabela vazia), o
 * negócio e o consentimento ainda aparecem — a gaveta não pode ficar em branco
 * por causa de uma consulta secundária.
 */
export function useContactTimeline(
  stakeholderId: string | null | undefined,
  enabled: boolean,
) {
  const orgId = getActiveOrgId();

  return useQuery<ContatoTimeline>({
    queryKey: ["contact-timeline", stakeholderId, orgId],
    enabled: !!stakeholderId && enabled && !!orgId,
    queryFn: async () => {
      const [contatoRes, destinatariosRes, negociosRes, consentRes] = await Promise.all([
        db
          .from("stakeholders")
          .select("id, created_at, last_contacted_at")
          .eq("id", stakeholderId!)
          .maybeSingle(),
        db
          .from("campaign_recipients")
          .select(
            "id, campaign_id, sent_at, replied_at, bounced_at, unsubscribed_at, first_opened_at, first_clicked_at",
          )
          .eq("stakeholder_id", stakeholderId!)
          .order("created_at", { ascending: false })
          .limit(80),
        db
          .from("deals")
          .select("id, title, created_at, closed_at, value, currency")
          .eq("stakeholder_id", stakeholderId!)
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
          .limit(40),
        db
          .from("consent_records")
          .select("id, finalidade, status, created_at, origem")
          .eq("stakeholder_id", stakeholderId!)
          .order("created_at", { ascending: false })
          .limit(40),
      ]);

      if (contatoRes.error) throw contatoRes.error;

      const destinatarios = (destinatariosRes.data ?? []) as {
        id: string;
        campaign_id: string | null;
        sent_at: string | null;
        replied_at: string | null;
        bounced_at: string | null;
        unsubscribed_at: string | null;
        first_opened_at: string | null;
        first_clicked_at: string | null;
      }[];
      const destinatarioIds = destinatarios.map((d) => d.id);
      const negocios = (negociosRes.data ?? []) as {
        id: string;
        title: string | null;
        created_at: string;
        closed_at: string | null;
        value: number | null;
        currency: string | null;
      }[];
      const negocioIds = negocios.map((n) => n.id);

      const [eventosRes, atividadesRes, campanhasRes] = await Promise.all([
        destinatarioIds.length
          ? db
              .from("campaign_events")
              .select("id, event_type, occurred_at, url, recipient_id")
              .in("recipient_id", destinatarioIds)
              .order("occurred_at", { ascending: false })
              .limit(120)
          : Promise.resolve({ data: [] as { id: string; event_type: string; occurred_at: string; url: string | null; recipient_id: string }[] }),
        negocioIds.length
          ? db
              .from("deal_activities")
              .select("id, title, content, type, created_at")
              .in("deal_id", negocioIds)
              .order("created_at", { ascending: false })
              .limit(60)
          : Promise.resolve({ data: [] as { id: string; title: string | null; content: string | null; type: string | null; created_at: string }[] }),
        // Nome da campanha: sem ele a gaveta dizia só "Campanha de e-mail".
        (() => {
          const ids = Array.from(new Set(destinatarios.map((d) => d.campaign_id).filter((id): id is string => !!id)));
          return ids.length
            ? db.from("campaigns").select("id, name").in("id", ids)
            : Promise.resolve({ data: [] as { id: string; name: string }[] });
        })(),
      ]);

      const nomesDeCampanha = new Map(
        ((campanhasRes.data ?? []) as { id: string; name: string }[]).map((c) => [c.id, c.name]),
      );
      const nomeDaCampanha = (campaignId: string | null) => (campaignId ? nomesDeCampanha.get(campaignId) ?? null : null);

      const fonte: FonteTimelineContato = {
        campanhas: destinatarios.map((d) => ({ ...d, campanha: nomeDaCampanha(d.campaign_id) })),
        eventos: (
          (eventosRes.data ?? []) as { id: string; event_type: string; occurred_at: string; url: string | null; recipient_id: string }[]
        ).map((e) => ({
          ...e,
          campanha: nomeDaCampanha(
            destinatarios.find((d) => d.id === e.recipient_id)?.campaign_id ?? null,
          ),
        })),
        negocios: negocios.map((n) => ({ ...n, valor: n.value, moeda: n.currency })),
        atividades: (atividadesRes.data ?? []) as {
          id: string;
          title: string | null;
          content: string | null;
          type: string | null;
          created_at: string;
        }[],
        consentimentos: (consentRes.data ?? []) as {
          id: string;
          finalidade: string | null;
          status: string | null;
          created_at: string;
          origem: string | null;
        }[],
        criadoEm: (contatoRes.data?.created_at as string | null) ?? null,
        ultimoContatoEm: (contatoRes.data?.last_contacted_at as string | null) ?? null,
      };

      return { timeline: montarTimelineContato(fonte), resumo: resumoDoContato(fonte) };
    },
  });
}