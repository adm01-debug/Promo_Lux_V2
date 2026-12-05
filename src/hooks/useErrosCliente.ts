import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getActiveOrgId } from "@/integrations/supabase/withOrg";

/**
 * Item 59 (reverificacao 2026-12-05): leitura dos erros que o navegador
 * reportou. A RPC `read_client_error_summary` confere no servidor que quem
 * pede e admin da organizacao; aqui so carregamos e agregamos por periodo.
 */
export interface ErroClienteResumo {
  fingerprint: string;
  origem: string;
  message: string | null;
  ocorrencias: number;
  ultima_em: string;
  primeira_em: string;
  orgs_afetadas: number;
  usuarios_afetados: number;
  ultima_url: string | null;
}

const PERIODOS = {
  "24h": 24,
  "7d": 168,
  "30d": 720,
} as const;

export type PeriodoErros = keyof typeof PERIODOS;

export function horasDoPeriodo(periodo: PeriodoErros): number {
  return PERIODOS[periodo];
}

export async function carregarErrosCliente(horas: number): Promise<ErroClienteResumo[]> {
  const orgId = getActiveOrgId();
  if (!orgId) return [];
  const { data, error } = await supabase.rpc("read_client_error_summary", {
    _org_id: orgId,
    _horas: horas,
    _limite: 100,
  });
  if (error) throw error;
  return (data ?? []) as ErroClienteResumo[];
}

export function useErrosCliente(periodo: PeriodoErros = "7d") {
  const horas = horasDoPeriodo(periodo);
  return useQuery({
    queryKey: ["client-errors", horas],
    queryFn: () => carregarErrosCliente(horas),
    staleTime: 60_000,
  });
}
