import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { exigirLinhaGravada } from "@/lib/write-guard";

/**
 * Gap H16 — consentimento por titular, granular por finalidade (LGPD art. 8º).
 *
 * `consent_records` é append-only: conceder/revogar grava um evento novo e o
 * estado vigente é sempre o último evento. Por isso não existe update/delete —
 * corrigir um registro é inserir o evento seguinte.
 */
export const FINALIDADES = [
  "marketing_email",
  "marketing_whatsapp",
  "marketing_sms",
  "enriquecimento",
  "analytics",
  "compartilhamento_terceiros",
] as const;

export type Finalidade = (typeof FINALIDADES)[number];
export type StatusConsentimento = "concedido" | "revogado";

export const FINALIDADE_LABEL: Record<Finalidade, string> = {
  marketing_email: "E-mail marketing",
  marketing_whatsapp: "WhatsApp marketing",
  marketing_sms: "SMS marketing",
  enriquecimento: "Enriquecimento de dados",
  analytics: "Analytics",
  compartilhamento_terceiros: "Compartilhamento com terceiros",
};

export const BASE_LEGAL_LABEL: Record<string, string> = {
  consentimento: "Consentimento",
  legitimo_interesse: "Legítimo interesse",
  execucao_contrato: "Execução de contrato",
  obrigacao_legal: "Obrigação legal",
};

export const ORIGEM_LABEL: Record<string, string> = {
  formulario: "Formulário",
  importacao: "Importação",
  api: "API",
  manual: "Registro manual",
  descadastro: "Descadastro",
  contrato: "Contrato",
};

export interface ConsentimentoVigente {
  subject_email: string;
  finalidade: Finalidade;
  status: StatusConsentimento;
  base_legal: string;
  origem: string;
  evidencia: string | null;
  decidido_em: string;
}

export interface ConsentimentoEvento extends Omit<ConsentimentoVigente, "decidido_em"> {
  id: string;
  created_at: string;
}

export interface ConsentimentoEmpresa {
  /** Uma linha por e-mail × finalidade com evento registrado. */
  vigente: ConsentimentoVigente[];
  /** Histórico completo dos eventos gravados para esta empresa. */
  historico: ConsentimentoEvento[];
}

export const useConsentimentoEmpresa = (
  companyId: string | null | undefined,
  emails: string[],
  enabled = true,
) => {
  const { user } = useAuth();
  const { activeOrgId: orgId } = useActiveOrganization();
  const alvos = Array.from(new Set(emails.map((e) => e.trim().toLowerCase()).filter(Boolean)));

  return useQuery<ConsentimentoEmpresa>({
    queryKey: ["company-consent", companyId, orgId, alvos.join(",")],
    enabled: enabled && !!user && !!orgId && !!companyId && alvos.length > 0,
    staleTime: 15_000,
    queryFn: async () => {
      // View: leitura pela RLS da tabela base (security_invoker), mesmo padrão
      // de `deal_lost_reason_stats` em useLostReasons.
      const [vigenteRes, historicoRes] = await Promise.all([
        supabase
          .from("consentimento_atual")
          .select("subject_email,finalidade,status,base_legal,origem,evidencia,decidido_em")
          .eq("organization_id", orgId!)
          .in("subject_email", alvos),
        db
          .from("consent_records")
          .select("id,subject_email,finalidade,status,base_legal,origem,evidencia,created_at")
          .eq("company_id", companyId!)
          .order("created_at", { ascending: false })
          .limit(50),
      ]);
      if (vigenteRes.error) throw vigenteRes.error;
      if (historicoRes.error) throw historicoRes.error;
      return {
        vigente: (vigenteRes.data ?? []) as ConsentimentoVigente[],
        historico: (historicoRes.data ?? []) as ConsentimentoEvento[],
      };
    },
  });
};

export interface RegistrarConsentimentoInput {
  email: string;
  finalidade: Finalidade;
  status: StatusConsentimento;
  baseLegal?: string;
  evidencia?: string | null;
  companyId?: string | null;
  stakeholderId?: string | null;
}

/** Grava um evento de consentimento. Só manager/admin passam na RLS. */
export const useRegistrarConsentimento = (companyId?: string | null) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: RegistrarConsentimentoInput) => {
      const { data, error } = await db
        .from("consent_records")
        .insert({
          subject_email: input.email.trim().toLowerCase(),
          finalidade: input.finalidade,
          status: input.status,
          base_legal: input.baseLegal ?? "consentimento",
          origem: "manual",
          evidencia: input.evidencia ?? null,
          company_id: input.companyId ?? companyId ?? null,
          stakeholder_id: input.stakeholderId ?? null,
          created_by: user?.id ?? null,
        })
        .select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "Só gestores podem registrar consentimento.");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["company-consent"] });
    },
  });
};
