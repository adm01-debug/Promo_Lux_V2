import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveOrganization } from "@/contexts/active-org-context";

export type ResultadoLogin = "pendente" | "sucesso" | "falha" | "bloqueado";
export type FiltroResultado = "todos" | "sucesso" | "falha" | "bloqueado";

export interface TentativaLogin {
  id: string;
  criado_em: string;
  ultima_em: string;
  email: string;
  conta_existe: boolean;
  ip: string | null;
  user_agent: string | null;
  metodo: string;
  resultado: ResultadoLogin;
  repeticoes: number;
  total_sucesso: number;
  total_falha: number;
  total_bloqueado: number;
  /** Total de linhas do filtro no periodo: e o que diz se ha proxima pagina. */
  total_linhas: number;
}

export const TAMANHO_PAGINA = 50;

/**
 * AU13: tentativas de login das pessoas da organização. A RPC
 * `read_login_attempts_pagina` confere no servidor que quem pede é administrador
 * e decide quais e-mails ele pode ver.
 *
 * D193: o histórico é guardado para sempre, então a tela lê uma página por vez —
 * sem isso o que passasse das 200 primeiras linhas ficava invisível.
 */
export function useTentativasLogin(
  horas: number,
  resultado: FiltroResultado,
  pagina: number,
  tamanho: number = TAMANHO_PAGINA,
) {
  const { activeOrgId } = useActiveOrganization();
  return useQuery({
    queryKey: ["login-attempts", activeOrgId, horas, resultado, pagina, tamanho],
    enabled: !!activeOrgId,
    staleTime: 60_000,
    placeholderData: (anterior) => anterior,
    queryFn: async (): Promise<TentativaLogin[]> => {
      const { data, error } = await supabase.rpc("read_login_attempts_pagina", {
        _org_id: activeOrgId ?? "",
        _horas: horas,
        _resultado: resultado === "todos" ? undefined : resultado,
        _limite: tamanho,
        _deslocamento: pagina * tamanho,
      });
      if (error) throw error;
      return (data ?? []) as TentativaLogin[];
    },
  });
}
