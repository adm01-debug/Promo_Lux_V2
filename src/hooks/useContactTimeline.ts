import { useQuery } from "@tanstack/react-query";
import { db, getActiveOrgId } from "@/integrations/supabase/withOrg";
import {
<<<<<<< HEAD
  consentimentoVigente,
  montarTimelineContato,
  resumoDoContato,
  type CompanyTimelineEntry,
  type FonteTimelineContato,
} from "@/lib/contactTimeline";

export type { CompanyTimelineEntry };

export interface ContatoTimeline {
  timeline: CompanyTimelineEntry[];
  resumo: ReturnType<typeof resumoDoContato>;
  /** Quantos negócios têm este contato como contato principal. */
  negocios: number;
  /** Consentimento vigente por finalidade (o último evento de cada uma vence). */
  consentimentos: { finalidade: string; status: string; em: string | null }[];
}

interface ContatoBusca {
  id: string;
  email?: string | null;
}

/**
 * Histórico do decisor (E100 / G02-B3): campanhas que recebeu, negócios em que
 * é o contato principal, atividades desses negócios e consentimento de LGPD.
 *
 * Escopado pela organização ativa como o resto do app. As fontes são
 * complementares de propósito: se a campanha falhar (RLS, tabela vazia), o
 * negócio e o consentimento ainda aparecem — a gaveta não pode ficar em branco
 * por causa de uma consulta secundária.
 *
 * O consentimento é buscado pelo vínculo (`stakeholder_id`) **e** pelo e-mail do
 * titular (`subject_email`): registro feito antes de o contato existir só tem o
 * e-mail gravado, e é justamente a revogação que não pode passar despercebida.
 */
export function useContactTimeline(
  contato: ContatoBusca | string | null | undefined,
  enabled: boolean,
) {
  const orgId = getActiveOrgId();
  const stakeholderId = typeof contato === "string" ? contato : contato?.id ?? null;
  const email = (typeof contato === "string" ? null : contato?.email)?.trim().toLowerCase() || null;

  return useQuery<ContatoTimeline>({
    queryKey: ["contact-timeline", stakeholderId, email, orgId],
    enabled: !!stakeholderId && enabled && !!orgId,
    queryFn: async () => {
      const [contatoRes, destinatariosRes, negociosRes, consentVinculoRes, consentEmailRes] = await Promise.all([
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
        email
          ? db
              .from("consent_records")
              .select("id, finalidade, status, created_at, origem")
              .eq("subject_email", email)
              .order("created_at", { ascending: false })
              .limit(40)
          : Promise.resolve({ data: null }),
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
=======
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
>>>>>>> refs/tmp/pr825
          : Promise.resolve({
              data: [] as {
                id: string;
                event_type: string;
                occurred_at: string;
                url: string | null;
                recipient_id: string;
              }[],
            }),
<<<<<<< HEAD
        negocioIds.length
          ? db
              .from("deal_activities")
              .select("id, title, content, type, created_at")
              .in("deal_id", negocioIds)
              .order("created_at", { ascending: false })
              .limit(60)
          : Promise.resolve({
              data: [] as {
                id: string;
                title: string | null;
                content: string | null;
                type: string | null;
                created_at: string;
              }[],
            }),
        // Nome da campanha: sem ele a gaveta dizia só "Campanha de e-mail".
        (() => {
          const ids = Array.from(
            new Set(destinatarios.map((d) => d.campaign_id).filter((id): id is string => !!id)),
=======
        (() => {
          const ids = Array.from(
            new Set(
              recipients
                .map((r) => r.campaign_id)
                .filter((id): id is string => !!id),
            ),
>>>>>>> refs/tmp/pr825
          );
          return ids.length
            ? db.from("campaigns").select("id, name").in("id", ids)
            : Promise.resolve({ data: [] as { id: string; name: string }[] });
        })(),
      ]);

<<<<<<< HEAD
      const nomesDeCampanha = new Map(
        ((campanhasRes.data ?? []) as { id: string; name: string }[]).map((c) => [c.id, c.name] as const),
      );
      const nomeDaCampanha = (campaignId: string | null) =>
        campaignId ? nomesDeCampanha.get(campaignId) ?? null : null;
      const campanhaDoDestinatario = new Map(destinatarios.map((d) => [d.id, d.campaign_id] as const));

      type RegistroConsentimento = NonNullable<FonteTimelineContato["consentimentos"]>[number];
      const porVinculo = (consentVinculoRes.data ?? []) as RegistroConsentimento[];
      const porEmail = (consentEmailRes.data ?? []) as RegistroConsentimento[];
      // O mesmo registro pode vir pelos dois caminhos; a chave de dedup é o id.
      const consentimentos = [...new Map([...porVinculo, ...porEmail].map((c) => [c.id, c])).values()].sort(
        (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
      );

      const fonte: FonteTimelineContato = {
        campanhas: destinatarios.map((d) => ({ ...d, campanha: nomeDaCampanha(d.campaign_id) })),
        eventos: (
          (eventosRes.data ?? []) as {
            id: string;
            event_type: string;
            occurred_at: string;
            url: string | null;
            recipient_id: string;
          }[]
        ).map((e) => ({ ...e, campanha: nomeDaCampanha(campanhaDoDestinatario.get(e.recipient_id) ?? null) })),
        negocios: negocios.map((n) => ({ ...n, valor: n.value, moeda: n.currency })),
        atividades: (atividadesRes.data ?? []) as NonNullable<FonteTimelineContato["atividades"]>,
        consentimentos,
        criadoEm: (contatoRes.data?.created_at as string | null) ?? null,
        ultimoContatoEm: (contatoRes.data?.last_contacted_at as string | null) ?? null,
      };

      return {
        timeline: montarTimelineContato(fonte),
        resumo: resumoDoContato(fonte),
        negocios: negocios.length,
        consentimentos: consentimentoVigente(consentimentos),
      } satisfies ContatoTimeline;
    },
  });
}
=======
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
>>>>>>> refs/tmp/pr825
