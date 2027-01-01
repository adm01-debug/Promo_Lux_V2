import { useInfiniteQuery } from "@tanstack/react-query";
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

/** Tamanho de cada página. O banco também limita a 500 por chamada. */
export const TAMANHO_PAGINA_LOGINS = 200;

/**
 * AU13: tentativas de login das pessoas da organização. A RPC
 * `read_login_attempts` confere no servidor que quem pede é administrador e
 * decide quais e-mails ele pode ver.
 *
 * O histórico é guardado para sempre (decisão do dono de 26/12/2026), então a
 * tela carrega por páginas: cada página vira uma chamada com um deslocamento
 * maior, e o botão "Carregar mais" continua de onde parou.
 */
export function useTentativasLogin(horas: number, resultado: FiltroResultado) {
  const { activeOrgId } = useActiveOrganization();
  return useInfiniteQuery({
    queryKey: ["login-attempts", activeOrgId, horas, resultado],
    enabled: !!activeOrgId,
    staleTime: 60_000,
    initialPageParam: 0,
    queryFn: async ({ pageParam }): Promise<TentativaLogin[]> => {
      const { data, error } = await supabase.rpc("read_login_attempts", {
        _org_id: activeOrgId ?? "",
        _horas: horas,
        _resultado: resultado === "todos" ? undefined : resultado,
        _limite: TAMANHO_PAGINA_LOGINS,
        _deslocamento: pageParam,
      });
      if (error) throw error;
      return (data ?? []) as TentativaLogin[];
    },
    getNextPageParam: (ultima, paginas) => {
      // Página incompleta significa que o histórico do período acabou.
      if (ultima.length < TAMANHO_PAGINA_LOGINS) return undefined;
      return paginas.length * TAMANHO_PAGINA_LOGINS;
    },
  });
}
