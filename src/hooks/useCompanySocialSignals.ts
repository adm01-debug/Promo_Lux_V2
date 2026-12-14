import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { useActiveOrganization } from "@/contexts/active-org-context";
import {
  extrairHandleInstagram,
  lerPerfil,
  lerPosts,
  resumirPosts,
  type PerfilSocial,
  type PostSocial,
  type ResumoSocial,
} from "@/lib/social-signals";

export interface SocialSignals {
  perfil: PerfilSocial | null;
  posts: PostSocial[];
  resumo: ResumoSocial;
  /** Quando a coleta mais recente terminou; `null` se nunca houve coleta. */
  coletadoEm: string | null;
  /** `true` quando existe coleta mas ela nao trouxe post nem perfil. */
  coletaVazia: boolean;
}

const VAZIO: SocialSignals = {
  perfil: null,
  posts: [],
  resumo: resumirPosts([], null),
  coletadoEm: null,
  coletaVazia: false,
};

/**
 * Sinais sociais da empresa na ficha (gap D6).
 *
 * Le `instagram_scrape_results` — o que o `instagram-worker` ja coletou — em vez
 * de chamar a API do Instagram na abertura da ficha: a coleta e paga por
 * requisicao e a leitura do historico e gratuita. O botao "Coletar agora"
 * enfileira pelo `instagram-enqueue`, o mesmo caminho do painel de Monitoring.
 *
 * `target_value` e gravado normalizado pela edge (`normalizeTarget`: minusculo,
 * sem `@`), por isso os alvos comparados aqui sao handle e URL em minusculo.
 */
export function useCompanySocialSignals(
  instagramUrl: string | null | undefined,
) {
  const handle = useMemo(
    () => extrairHandleInstagram(instagramUrl),
    [instagramUrl],
  );
  const alvos = useMemo(() => {
    if (!handle) return [];
    const lista = [handle];
    const url = (instagramUrl ?? "").trim().toLowerCase();
    if (url && url !== handle) lista.push(url);
    return lista;
  }, [handle, instagramUrl]);

  const coleta = useQuery({
    queryKey: ["company-social-signals", alvos.join("|")],
    enabled: alvos.length > 0,
    staleTime: 60_000,
    queryFn: async (): Promise<SocialSignals> => {
      const { data, error } = await db
        .from("instagram_scrape_results")
        .select("normalized, item_type, target_value, fetched_at")
        .in("target_value", alvos)
        .order("fetched_at", { ascending: false })
        .limit(300);
      if (error) throw error;
      const linhas = (data ?? []) as Array<{
        normalized: unknown;
        fetched_at: string;
      }>;
      const itens = linhas.map((l) => l.normalized);
      const perfil = lerPerfil(itens);
      const posts = lerPosts(itens);
      return {
        perfil,
        posts,
        resumo: resumirPosts(posts, perfil?.seguidores ?? null),
        coletadoEm: linhas[0]?.fetched_at ?? null,
        coletaVazia: perfil === null && posts.length === 0,
      };
    },
  });

  return {
    handle,
    temPerfilInstagram: Boolean(handle),
    sinais: coleta.data ?? VAZIO,
    carregando: coleta.isLoading,
    erro: coleta.error ? (coleta.error as Error).message : null,
    recarregar: coleta.refetch,
  };
}

/**
 * Enfileira a coleta do perfil e dos posts mais recentes da empresa. Serve a
 * ficha e o painel de Monitoring com o mesmo contrato da edge.
 */
export function useColetarSinaisSociais(
  instagramUrl: string | null | undefined,
) {
  const { activeOrgId } = useActiveOrganization();
  const qc = useQueryClient();
  const handle = useMemo(
    () => extrairHandleInstagram(instagramUrl),
    [instagramUrl],
  );

  const mutacao = useMutation({
    mutationFn: async () => {
      if (!handle)
        throw new Error("A empresa nao tem perfil do Instagram cadastrado.");
      const corpo = {
        target_value: handle,
        params: { limit: 24 },
        ...(activeOrgId ? { organization_id: activeOrgId } : {}),
      };
      for (const targetType of ["profile", "posts"] as const) {
        const { data, error } = await supabase.functions.invoke<{
          error?: string;
        }>("instagram-enqueue", {
          body: { target_type: targetType, ...corpo },
        });
        if (error) throw error;
        if (data?.error) throw new Error(data.error);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["company-social-signals"] });
      qc.invalidateQueries({ queryKey: ["instagram-worker-health"] });
    },
  });

  return {
    podeColetar: Boolean(handle),
    coletar: mutacao.mutateAsync,
    coletando: mutacao.isPending,
  };
}
