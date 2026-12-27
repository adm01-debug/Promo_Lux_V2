import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/lib/aviso";

export type CircuitBreakerState = "closed" | "open" | "half-open";

export interface CircuitBreaker {
  service_name: string;
  state: CircuitBreakerState;
  failure_count: number;
  last_failure_at: string | null;
  opened_at: string | null;
  threshold: number;
  reset_timeout_ms: number;
}

/**
 * Lê o estado dos disjuntores (circuit breakers) dos serviços externos.
 * Atualiza a cada 30s: equilíbrio entre reatividade e carga no banco
 * (reduz ~66% das queries vs. o polling anterior de 10s sem perda
 * perceptível de sinal, já que reset_timeout_ms típico é 60s).
 */
export function useCircuitBreakers() {
  return useQuery({
    queryKey: ["circuit-breakers"],
    queryFn: async (): Promise<CircuitBreaker[]> => {
      const { data, error } = await supabase
        .from("circuit_breakers")
        .select("*")
        .order("service_name", { ascending: true });
      if (error) throw error;
      return (data ?? []) as CircuitBreaker[];
    },
    refetchInterval: 30_000,
  });
}

/**
 * Reset manual de um disjuntor — reabre o circuito (estado "closed") e zera a
 * contagem de falhas. Restrito a administradores no banco (RPC SECURITY DEFINER).
 */
/**
 * Traduz a recusa do banco ao reiniciar um disjuntor. A trava central (A-014)
 * recusa citando o login e o uid do chamador — texto tecnico que nao serve para
 * quem opera o painel.
 */
export function motivoDeFalhaAoReiniciar(mensagem: string): string {
  if (/administrador da plataforma|service_role|permission denied/i.test(mensagem)) {
    return "Só o administrador da plataforma pode reiniciar um disjuntor.";
  }
  return `Falha ao reiniciar disjuntor: ${mensagem}`;
}

export function useResetCircuitBreaker() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (serviceName: string) => {
      const { data, error } = await supabase.rpc("reset_circuit_breaker", {
        _service_name: serviceName,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["circuit-breakers"] });
      toast.success("Disjuntor reiniciado com sucesso.");
    },
    onError: (err: Error) => {
      toast.error(motivoDeFalhaAoReiniciar(err.message));
    },
  });
}
