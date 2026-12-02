import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { formatCnpj, normalizeCnpj } from "@/lib/cnpj";

/**
 * Enriquecimentos por CNPJ que não concluíram (etapa 270).
 *
 * Fonte: `cnpj_enrich_queue`, que já guarda estado e último erro. A RLS da
 * tabela é `requested_by = auth.uid()` (migration `20260723163333`), então a
 * leitura devolve apenas o que o próprio usuário pediu — não há vazamento
 * entre organizações e nenhuma coluna `organization_id` para escopar.
 *
 * O nome da empresa é resolvido em UMA consulta escopada pela org ativa. O
 * casamento tenta os dois formatos porque `companies.cnpj` é texto livre no
 * banco (achado G20-1): a fila sempre guarda 14 dígitos, o cadastro pode ter
 * máscara.
 */

/** Estados que significam "não enriqueceu" — pendente/processando ficam fora. */
const FAILED_STATUSES = ["failed", "not_found"] as const;

const LIMIT = 20;

export interface CnpjEnrichFailure {
  id: string;
  cnpj: string;
  /** CNPJ com máscara, pronto para a tela. */
  cnpjFormatted: string;
  status: string;
  /** Texto cru do provedor — use só via `describeEnrichFailure`, nunca na tela. */
  lastError: string | null;
  attempts: number;
  maxAttempts: number;
  updatedAt: string;
  /** Nome da empresa da org ativa com este CNPJ, quando existe. */
  companyName: string | null;
  companyId: string | null;
}

export function useCnpjEnrichFailures() {
  const { activeOrgId } = useActiveOrganization();
  return useQuery({
    queryKey: ["cnpj-enrich-failures", activeOrgId],
    queryFn: async (): Promise<CnpjEnrichFailure[]> => {
      const { data, error } = await supabase
        .from("cnpj_enrich_queue")
        .select("id, cnpj, status, last_error, attempts, max_attempts, updated_at")
        .in("status", [...FAILED_STATUSES])
        .order("updated_at", { ascending: false })
        .limit(LIMIT);
      if (error) throw error;

      const rows = data ?? [];
      if (rows.length === 0) return [];

      // Um request só: dígitos e máscara de cada CNPJ da página.
      const candidates = Array.from(
        new Set(rows.flatMap((r) => [r.cnpj, formatCnpj(r.cnpj)])),
      );
      let byCnpj = new Map<string, { id: string; name: string }>();
      if (activeOrgId) {
        // Erro ignorado de proposito: o nome so decora a linha; sem ele o
        // motivo continua visivel com o CNPJ (fallback logo abaixo).
        const { data: companies } = await db
          .from("companies")
          .select("id, name, cnpj")
          .in("cnpj", candidates);
        byCnpj = new Map(
          (companies ?? [])
            .filter((c): c is { id: string; name: string; cnpj: string } => !!c.cnpj)
            .map((c) => [normalizeCnpj(c.cnpj), { id: c.id, name: c.name }]),
        );
      }

      return rows.map((r) => {
        const company = byCnpj.get(normalizeCnpj(r.cnpj)) ?? null;
        return {
          id: r.id,
          cnpj: r.cnpj,
          cnpjFormatted: formatCnpj(r.cnpj),
          status: r.status,
          lastError: r.last_error,
          attempts: r.attempts,
          maxAttempts: r.max_attempts,
          updatedAt: r.updated_at,
          companyName: company?.name ?? null,
          companyId: company?.id ?? null,
        };
      });
    },
    refetchOnWindowFocus: false,
  });
}
