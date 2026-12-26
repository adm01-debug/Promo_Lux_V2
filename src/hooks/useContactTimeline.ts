import { useQuery } from "@tanstack/react-query";
import { db, getActiveOrgId } from "@/integrations/supabase/withOrg";
import {
  montarTimelineDoContato,
  type AtividadeDoNegocio,
  type ConsentimentoDoContato,
  type EnvioDeCampanha,
  type EventoDoContato,
  type NegocioDoContato,
} from "@/lib/contactTimeline";
import type { CompanyTimelineEntry } from "@/lib/companyTimeline";

/**
 * Linha do tempo de um contato (G02-B3): campanhas que ele recebeu e abriu, os
 * negócios em que aparece como decisor com as atividades registradas neles e os
 * consentimentos de LGPD. Cada fonte é independente — se uma falhar por RLS ou
 * tabela vazia, as demais ainda aparecem.
 */
export function useContactTimeline(
  stakeholderId: string | null | undefined,
  email: string | null | undefined,
  enabled = true,
) {
  const orgId = getActiveOrgId();
  const ativo = !!stakeholderId && enabled && !!orgId;

  return useQuery<CompanyTimelineEntry[]>({
    queryKey: ["contact-timeline", stakeholderId, email ?? null, orgId],
    enabled: ativo,
    queryFn: async () => {
      const semFalha = async <T>(p: PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> => {
        const r = await p;
        if (r.error) return [];
        return (r.data ?? []) as T[];
      };

      const [recipients, deals] = await Promise.all([
        semFalha<{ id: string; campaign_id: string | null; sent_at: string | null }>(
          db
            .from("campaign_recipients")
            .select("id, campaign_id, sent_at")
            .eq("stakeholder_id", stakeholderId!)
            .order("sent_at", { ascending: false })
            .limit(50),
        ),
        semFalha<{ id: string; title: string | null; created_at: string; closed_at: string | null; value: number | null; currency: string | null }>(
          db
            .from("deals")
            .select("id, title, created_at, closed_at, value, currency")
            .eq("stakeholder_id", stakeholderId!)
            .order("created_at", { ascending: false })
            .limit(50),
        ),
      ]);

      const recipientIds = recipients.map((r) => r.id);
      const campaignIds = Array.from(new Set(recipients.map((r) => r.campaign_id).filter((id): id is string => !!id)));
      const dealIds = deals.map((d) => d.id);

      const [campanhas, eventos, atividades, consentimentos] = await Promise.all([
        campaignIds.length
          ? semFalha<{ id: string; name: string }>(db.from("campaigns").select("id, name").in("id", campaignIds))
          : Promise.resolve([]),
        recipientIds.length
          ? semFalha<{ id: string; recipient_id: string; event_type: string; occurred_at: string; url: string | null }>(
              db
                .from("campaign_events")
                .select("id, recipient_id, event_type, occurred_at, url")
                .in("recipient_id", recipientIds)
                .order("occurred_at", { ascending: false })
                .limit(80),
            )
          : Promise.resolve([]),
        dealIds.length
          ? semFalha<{ id: string; title: string; content: string | null; type: string; created_at: string }>(
              db
                .from("deal_activities")
                .select("id, title, content, type, created_at")
                .in("deal_id", dealIds)
                .order("created_at", { ascending: false })
                .limit(80),
            )
          : Promise.resolve([]),
        semFalha<{ id: string; finalidade: string; status: string; base_legal: string; origem: string; created_at: string }>(
          db
            .from("consent_records")
            .select("id, finalidade, status, base_legal, origem, created_at")
            .eq("stakeholder_id", stakeholderId!)
            .order("created_at", { ascending: false })
            .limit(40),
        ),
      ]);

      const nomesDeCampanha = new Map(campanhas.map((c) => [c.id, c.name]));
      const empresaPorDestinatario = new Map(recipients.map((r) => [r.id, r.campaign_id] as const));
      const nomeDaCampanhaDe = (recipientId: string | null) => {
        const campaignId = recipientId ? empresaPorDestinatario.get(recipientId) : null;
        return (campaignId && nomesDeCampanha.get(campaignId)) || null;
      };

      const envios: EnvioDeCampanha[] = recipients.map((r) => ({
        id: r.id,
        campaign_id: r.campaign_id,
        sent_at: r.sent_at,
        campanha: nomeDaCampanhaDe(r.id),
      }));
      const eventosDoContato: EventoDoContato[] = eventos.map((e) => ({
        ...e,
        campanha: nomeDaCampanhaDe(e.recipient_id),
      }));
      const negocios: NegocioDoContato[] = deals.map((d) => ({
        ...d,
        valor: d.value,
        moeda: d.currency,
      }));
      const atividadesDoNegocio: AtividadeDoNegocio[] = atividades.map((a) => ({
        ...a,
        type: a.type ?? null,
      }));
      const consentimentosDoContato: ConsentimentoDoContato[] = consentimentos.map((c) => ({
        ...c,
        base_legal: c.base_legal ?? null,
        origem: c.origem ?? null,
      }));

      return montarTimelineDoContato({
        envios,
        eventos: eventosDoContato,
        negocios,
        atividades: atividadesDoNegocio,
        consentimentos: consentimentosDoContato,
      });
    },
  });
}
