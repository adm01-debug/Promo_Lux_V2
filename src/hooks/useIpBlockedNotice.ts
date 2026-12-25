/**
 * Aviso global de "seu IP não está liberado".
 *
 * Quando uma organização liga a restrição por IP (migration
 * 20261204190000_enforce_ip_allowlist.sql), quem está fora das faixas vê as
 * telas vazias: as policies retornam false e nada explica o motivo. O sintoma
 * chega ao suporte como "os dados sumiram".
 *
 * Este hook consulta `get_my_ip_access()` — que não passa por policy, e por
 * isso responde mesmo bloqueado — e, se o usuário estiver bloqueado, mostra um
 * toast fixo com o IP detectado e o que fazer. Rechecagem automática a cada
 * 60s enquanto o bloqueio persistir, para o aviso ir embora sozinho assim que
 * alguém liberar o IP no cadastro da organização.
 */
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "@/lib/aviso";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/auth-context";

const TOAST_ID = "ip-blocked";
const RECHECK_MS = 60_000;

export interface IpAccess {
  blocked: boolean;
  ip: string | null;
  org_id: string | null;
  rules: number;
}

export function useIpBlockedNotice() {
  const { user } = useAuth();

  const { data } = useQuery({
    queryKey: ["my-ip-access", user?.id],
    enabled: !!user,
    refetchInterval: (query) =>
      (query.state.data as IpAccess | undefined)?.blocked ? RECHECK_MS : false,
    staleTime: 30_000,
    retry: false,
    queryFn: async (): Promise<IpAccess> => {
      const { data: raw, error } = await supabase.rpc("get_my_ip_access");
      // Se a função ainda não existe no ambiente, não inventamos bloqueio.
      if (error) return { blocked: false, ip: null, org_id: null, rules: 0 };
      const r = (raw ?? {}) as Partial<IpAccess>;
      return {
        blocked: r.blocked ?? false,
        ip: r.ip ?? null,
        org_id: r.org_id ?? null,
        rules: r.rules ?? 0,
      };
    },
  });

  const blocked = !!data?.blocked;

  useEffect(() => {
    if (!blocked) {
      toast.dismiss(TOAST_ID);
      return;
    }
    const ip = data?.ip ?? "desconhecido";
    const hasRules = (data?.rules ?? 0) > 0;
    toast.error("Seu IP não está liberado", {
      id: TOAST_ID,
      duration: Infinity,
      description: hasRules
        ? `IP detectado: ${ip}. Esta organização está restrita a faixas de IP cadastradas, então nenhum dado aparece. Peça ao administrador para incluir este IP.`
        : `IP detectado: ${ip}. A restrição por IP está ligada nesta organização, mas nenhuma faixa foi cadastrada — peça ao administrador para cadastrar uma, ou desligar a restrição.`,
      action: {
        label: "Tentar de novo",
        onClick: () => {
          toast.dismiss(TOAST_ID);
          window.location.reload();
        },
      },
    });
  }, [blocked, data?.ip, data?.rules]);

  return { blocked, ip: data?.ip ?? null, rules: data?.rules ?? 0 };
}
