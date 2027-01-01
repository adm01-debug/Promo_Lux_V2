import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { useDemo } from "@/contexts/demo-context";
import { useActiveOrganization } from "@/contexts/active-org-context";
import {
  calcularAtribuicao,
  calcularAtribuicaoPorCanal,
  canalDaAtividade,
  toquesDeMensagem,
  type ModeloAtribuicao,
  type NegocioFechado,
  type Toque,
  type ToqueDeCampanha,
} from "@/lib/attribution";

/**
 * Atribuicao de receita por campanha a partir do que ja existe no banco:
 * `campaign_recipients` (toques por empresa/campanha), `deal_activities`
 * (ligacao, reuniao, LinkedIn e e-mail), alem
 * dos negocios fechados como ganhos (`deal_stages.type = 'won'`).
 *
 * `message_logs` nao tem `company_id`: a mensagem de WhatsApp/SMS chega a
 * empresa pelo telefone dela ou de um contato (`toquesDeMensagem`).
 */

/** Filtro `in` com milhares de ids estoura o tamanho da URL. */
const LOTE_DE_IDS = 200;

async function telefonesDasEmpresas(orgId: string, ids: string[]) {
  const telefones: { companyId: string | null; telefone: string | null }[] = [];
  for (let i = 0; i < ids.length; i += LOTE_DE_IDS) {
    const lote = ids.slice(i, i + LOTE_DE_IDS);
    const [empresas, contatos] = await Promise.all([
      supabase
        .from("companies")
        .select("id, phone")
        .eq("organization_id", orgId)
        .in("id", lote)
        .not("phone", "is", null),
      supabase
        .from("stakeholders")
        .select("company_id, phone")
        .eq("organization_id", orgId)
        .in("company_id", lote)
        .is("deleted_at", null)
        .not("phone", "is", null),
    ]);
    if (empresas.error) throw empresas.error;
    if (contatos.error) throw contatos.error;
    for (const e of empresas.data ?? []) telefones.push({ companyId: e.id, telefone: e.phone });
    for (const c of contatos.data ?? []) telefones.push({ companyId: c.company_id, telefone: c.phone });
  }
  return telefones;
}

export function useAtribuicao(modelo: ModeloAtribuicao) {
  const { isDemoMode } = useDemo();
  const { activeOrgId } = useActiveOrganization();

  return useQuery({
    queryKey: ["atribuicao-campanhas", modelo, isDemoMode, activeOrgId],
    queryFn: async () => {
      if (isDemoMode) {
        const toques: ToqueDeCampanha[] = [
          { companyId: "e1", campaignId: "k1", campanha: "Boas-vindas Q4", em: "2026-11-02T10:00:00Z" },
          { companyId: "e1", campaignId: "k2", campanha: "Case de sucesso", em: "2026-11-20T10:00:00Z" },
          { companyId: "e2", campaignId: "k2", campanha: "Case de sucesso", em: "2026-11-22T10:00:00Z" },
          { companyId: "e3", campaignId: "k1", campanha: "Boas-vindas Q4", em: "2026-11-05T10:00:00Z" },
        ];
        const negocios: NegocioFechado[] = [
          { id: "d1", companyId: "e1", valor: 12000, fechadoEm: "2026-11-30T00:00:00Z" },
          { id: "d2", companyId: "e2", valor: 8000, fechadoEm: "2026-12-01T00:00:00Z" },
          { id: "d3", companyId: "e9", valor: 5000, fechadoEm: "2026-11-28T00:00:00Z" },
        ];
        const resultado = calcularAtribuicao(toques, negocios, modelo);
        const toquesDeCanal: Toque[] = [
          { companyId: "e1", origemId: "act1", nome: "Ligação de descoberta", em: "2026-11-10T10:00:00Z", canal: "ligacao" },
          { companyId: "e1", origemId: "act2", nome: "Reunião de proposta", em: "2026-11-24T10:00:00Z", canal: "reuniao" },
          { companyId: "e2", origemId: "act3", nome: "Mensagem no LinkedIn", em: "2026-11-18T10:00:00Z", canal: "linkedin" },
          { companyId: "e3", origemId: "act4", nome: "WhatsApp de follow-up", em: "2026-11-12T10:00:00Z", canal: "mensagem" },
          { companyId: "e3", origemId: "k1", nome: "Boas-vindas Q4", em: "2026-11-05T10:00:00Z", canal: "campanha" },
        ];
        const porCanal = calcularAtribuicaoPorCanal(toquesDeCanal, negocios, modelo);
        return { ...resultado, canais: porCanal.canais };
      }

      if (!activeOrgId) throw new Error("Organizacao ativa nao definida");

      const etapasRes = await supabase
        .from("deal_stages")
        .select("id")
        .eq("organization_id", activeOrgId)
        .eq("type", "won");
      if (etapasRes.error) throw etapasRes.error;
      const ganhas = (etapasRes.data ?? []).map((e) => e.id);

      const [dealsRes, recipientesRes, campanhasRes, atividadesRes, mensagensRes] = await Promise.all([
        ganhas.length
          ? supabase
              .from("deals")
              .select("id, company_id, value, closed_at")
              .eq("organization_id", activeOrgId)
              .in("stage_id", ganhas)
              .not("closed_at", "is", null)
              .is("deleted_at", null)
              .limit(20000)
          : Promise.resolve({ data: [] as { id: string; company_id: string | null; value: number | null; closed_at: string | null }[], error: null }),
        supabase
          .from("campaign_recipients")
          .select("campaign_id, company_id, sent_at, first_opened_at, first_clicked_at, replied_at")
          .eq("organization_id", activeOrgId)
          .limit(20000),
        db.from("campaigns").select("id, name").limit(1000),
        supabase
          .from("deal_activities")
          .select("id, deal_id, type, title, created_at")
          .eq("organization_id", activeOrgId)
          .in("type", ["call", "meeting", "linkedin", "email"])
          .limit(20000),
        supabase
          .from("message_logs")
          .select("id, channel, to_number, sent_at")
          .eq("organization_id", activeOrgId)
          .in("status", ["sent", "delivered"])
          .not("sent_at", "is", null)
          .limit(20000),
      ]);
      if (dealsRes.error) throw dealsRes.error;
      if (recipientesRes.error) throw recipientesRes.error;
      if (campanhasRes.error) throw campanhasRes.error;
      if (atividadesRes.error) throw atividadesRes.error;
      if (mensagensRes.error) throw mensagensRes.error;

      const nomeDaCampanha = new Map<string, string>();
      for (const c of campanhasRes.data ?? []) nomeDaCampanha.set(c.id, c.name);

      const toques: ToqueDeCampanha[] = [];
      for (const r of recipientesRes.data ?? []) {
        if (!r.company_id || !r.campaign_id) continue;
        const em = r.replied_at ?? r.first_clicked_at ?? r.first_opened_at ?? r.sent_at;
        if (!em) continue;
        toques.push({
          companyId: r.company_id,
          campaignId: r.campaign_id,
          campanha: nomeDaCampanha.get(r.campaign_id) ?? "Campanha removida",
          em,
        });
      }

      const negocios: NegocioFechado[] = [];
      for (const d of dealsRes.data ?? []) {
        if (!d.company_id || !d.closed_at) continue;
        negocios.push({ id: d.id, companyId: d.company_id, valor: Number(d.value ?? 0), fechadoEm: d.closed_at });
      }

      const resultado = calcularAtribuicao(toques, negocios, modelo);

      // E104: toques de canal a partir das campanhas, atividades e mensagens.
      const empresaDoDeal = new Map<string, string>();
      for (const d of dealsRes.data ?? []) {
        if (d.company_id) empresaDoDeal.set(d.id, d.company_id);
      }
      const toquesDeCanal: Toque[] = toques.map((c) => ({
        companyId: c.companyId,
        origemId: c.campaignId,
        nome: c.campanha,
        em: c.em,
        canal: "campanha",
      }));
      const mensagens = mensagensRes.data ?? [];
      if (mensagens.length > 0) {
        const empresas = [...new Set(empresaDoDeal.values())];
        toquesDeCanal.push(...toquesDeMensagem(mensagens, await telefonesDasEmpresas(activeOrgId, empresas)));
      }
      for (const a of atividadesRes.data ?? []) {
        const canal = canalDaAtividade(a.type);
        if (!canal || !a.deal_id || !a.created_at) continue;
        const companyId = empresaDoDeal.get(a.deal_id);
        if (!companyId) continue;
        toquesDeCanal.push({ companyId, origemId: a.id, nome: a.title ?? "", em: a.created_at, canal });
      }

      return { ...resultado, canais: calcularAtribuicaoPorCanal(toquesDeCanal, negocios, modelo).canais };
    },
    staleTime: 60_000,
  });
}