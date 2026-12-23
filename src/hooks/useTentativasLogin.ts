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
}

/**
 * AU13: tentativas de login das pessoas da organização. A RPC
 * `read_login_attempts` confere no servidor que quem pede é administrador e
 * decide quais e-mails ele pode ver.
 */
export function useTentativasLogin(horas: number, resultado: FiltroResultado) {
  const { activeOrgId } = useActiveOrganization();
  return useQuery({
    queryKey: ["login-attempts", activeOrgId, horas, resultado],
    enabled: !!activeOrgId,
    staleTime: 60_000,
    queryFn: async (): Promise<TentativaLogin[]> => {
      const { data, error } = await supabase.rpc("read_login_attempts" as never, {
        _org_id: activeOrgId,
        _horas: horas,
        _resultado: resultado === "todos" ? null : resultado,
        _limite: 200,
      } as never);
      if (error) throw error;
      return (data ?? []) as TentativaLogin[];
    },
  });
}
