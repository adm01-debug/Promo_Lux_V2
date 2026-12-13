import { useCallback, useEffect } from "react";
import { useResetOnChange } from "@/hooks/useSyncedState";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/auth-context";
import { getActiveOrgId } from "@/integrations/supabase/withOrg";
import { exigirLinhaGravada } from "@/lib/write-guard";
import { toast } from "sonner";

const LAYOUT_KEY = "lux-dashboard-widget-order";
const DASHBOARD_KEY = "default";

export interface DashboardWidget {
  id: string;
  visible?: boolean;
}

/** Lê o layout legado do localStorage (usado como cache e como fallback). */
function readLocal(): DashboardWidget[] | null {
  try {
    const raw = localStorage.getItem(LAYOUT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeLocal(widgets: DashboardWidget[]) {
  try {
    localStorage.setItem(LAYOUT_KEY, JSON.stringify(widgets));
  } catch {
    /* quota/privado: o banco continua sendo a fonte de verdade */
  }
}

/**
 * Layout do dashboard por usuário.
 *
 * Fonte de verdade = public.dashboard_layouts (por usuário, não por navegador).
 * O localStorage continua servindo de cache síncrono no primeiro render, então
 * quem já tinha ordem salva não vê o dashboard "pular" enquanto a query carrega.
 * Usuário novo/offline cai na ordem padrão do componente.
 */
export function useDashboardLayout<T extends string>(defaultOrder: T[]) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const orgId = getActiveOrgId();

  const query = useQuery({
    queryKey: ["dashboard_layout", user?.id, orgId, DASHBOARD_KEY],
    enabled: !!user,
    // layout muda por ação do usuário, não por outro cliente: sem polling
    staleTime: 1000 * 60 * 10,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("dashboard_layouts")
        .select("widgets")
        .eq("user_id", user!.id)
        .eq("dashboard_key", DASHBOARD_KEY)
        .maybeSingle();
      if (error) throw error;
      return data?.widgets as DashboardWidget[] | null ?? null;
    },
  });

  function reconciliar(ids: string[] | null): T[] {
    if (!ids) {
      // Estado inicial síncrono: evita flash de ordem padrão no primeiro paint.
      const local = readLocal();
      if (!local) return defaultOrder;
      const locais = local.map((w) => w.id).filter((id): id is T => (defaultOrder as string[]).includes(id));
      // preserva widgets novos que ainda não estavam no layout salvo
      const faltando = defaultOrder.filter((d) => !locais.includes(d));
      return [...locais, ...faltando];
    }
    const validos = ids.filter((id): id is T => (defaultOrder as string[]).includes(id));
    const faltando = defaultOrder.filter((d) => !validos.includes(d));
    return [...validos, ...faltando];
  }

  // Reconcilia banco -> tela no proprio render: a chave e a ordem gravada.
  // null = banco ainda sem resposta; "" = resposta vazia (cai na ordem padrao).
  const idsDoBanco =
    query.data == null ? null : query.data.map((w) => w.id).join(",");
  const ocultosDoBanco =
    query.data == null
      ? null
      : query.data
          .filter((w) => w.visible === false)
          .map((w) => w.id)
          .join(",");
  const [order, setOrder] = useResetOnChange<T[]>(idsDoBanco ?? "sem-layout", () =>
    reconciliar(idsDoBanco === null ? null : idsDoBanco.split(",")),
  );
  // Widget oculto nao sai da ordem: ele volta para o fim quando reexibido, e o
  // usuario nao perde o lugar dele no layout.
  const [ocultos, setOcultos] = useResetOnChange<T[]>(
    ocultosDoBanco ?? "sem-layout",
    () => {
      if (ocultosDoBanco == null || ocultosDoBanco === "") return [];
      return ocultosDoBanco
        .split(",")
        .filter((id): id is T => (defaultOrder as string[]).includes(id));
    },
  );

  // Espelha a ordem exibida no cache local (o banco segue via saveOrder).
  useEffect(() => {
    writeLocal(order.map((id) => ({ id })));
  }, [order]);

  const persist = useMutation({
    mutationFn: async (next: { ids: T[]; ocultos: T[] }) => {
      if (!user) return;
      const { data, error } = await supabase
        .from("dashboard_layouts")
        .upsert(
          {
            user_id: user.id,
            organization_id: orgId,
            dashboard_key: DASHBOARD_KEY,
            widgets: next.ids.map((id) => ({
              id,
              visible: !next.ocultos.includes(id),
            })) as unknown as never,
          },
          { onConflict: "user_id,organization_id,dashboard_key" },
        )
        .select("user_id");
      if (error) throw error;
      exigirLinhaGravada(data, "Você não tem permissão para salvar o layout nesta organização.");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dashboard_layout", user?.id, orgId, DASHBOARD_KEY] });
    },
    onError: (err: Error) => {
      // Layout é conforto, não dado crítico: avisa e mantém o cache local.
      toast.error("Não foi possível salvar o layout no servidor", {
        description: "A ordem continua salva neste navegador.",
      });
      void err;
    },
  });

  const saveOrder = useCallback(
    (next: T[]) => {
      setOrder(next);
      writeLocal(next.map((id) => ({ id })));
      persist.mutate({ ids: next, ocultos });
    },
    [persist, ocultos, setOrder],
  );

  /** Mostra/esconde um widget, mantendo-o na ordem para quando voltar. */
  const toggleVisible = useCallback(
    (id: T) => {
      const nextOcultos = ocultos.includes(id)
        ? ocultos.filter((o) => o !== id)
        : [...ocultos, id];
      setOcultos(nextOcultos);
      persist.mutate({ ids: order, ocultos: nextOcultos });
    },
    [ocultos, order, persist, setOcultos],
  );

  const resetOrder = useCallback(() => {
    setOcultos([]);
    saveOrder(defaultOrder);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saveOrder]);

  return {
    order,
    ocultos,
    saveOrder,
    toggleVisible,
    resetOrder,
    isLoading: query.isLoading,
    isSaving: persist.isPending,
    isPersisted: !!query.data,
  };
}