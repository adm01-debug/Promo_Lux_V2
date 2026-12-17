import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { ChangelogEntry } from "@/hooks/useChangelog";

export const CATEGORIAS_DE_NOVIDADE = [
  "feature",
  "fix",
  "improvement",
  "security",
  "breaking",
] as const;
export type CategoriaDeNovidade = (typeof CATEGORIAS_DE_NOVIDADE)[number];

export interface NovidadeParaSalvar {
  slug: string;
  title: string;
  body: string;
  category: CategoriaDeNovidade;
  version: string | null;
  published_at: string | null;
}

export const CHAVE_NOVIDADES_ADMIN = "admin-novidades";
export const LIMITE_DE_NOVIDADES = 50;

/**
 * A-112 — as novidades do produto (`public.changelog_entries`) só entravam por
 * INSERT manual no banco: `useChangelog` lê e nenhuma tela gravava.
 *
 * Escrita por `admin_salvar_novidade` (upsert pelo `slug`) e
 * `admin_apagar_novidade`, ambas `SECURITY DEFINER` restritas a
 * `has_role(auth.uid(), 'admin')` — a tabela não aceita INSERT/UPDATE do
 * cliente. A leitura é a mesma que o sino usa, liberada a qualquer autenticado.
 */
export function useNovidadesAdmin(habilitado = true) {
  const queryClient = useQueryClient();

  const lista = useQuery<ChangelogEntry[]>({
    queryKey: [CHAVE_NOVIDADES_ADMIN],
    enabled: habilitado,
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("changelog_entries")
        .select("id, slug, title, body, category, version, published_at")
        .order("published_at", { ascending: false })
        .limit(LIMITE_DE_NOVIDADES);
      if (error) throw error;
      return (data ?? []) as unknown as ChangelogEntry[];
    },
  });

  const invalidar = () => {
    void queryClient.invalidateQueries({ queryKey: [CHAVE_NOVIDADES_ADMIN] });
    // O sino de novidades lê a mesma tabela com outra chave.
    void queryClient.invalidateQueries({ queryKey: ["changelog_entries"] });
  };

  const salvar = useMutation({
    mutationFn: async (novidade: NovidadeParaSalvar) => {
      const { error } = await supabase.rpc("admin_salvar_novidade", {
        p_slug: novidade.slug,
        p_title: novidade.title,
        p_body: novidade.body,
        p_category: novidade.category,
        p_version: novidade.version,
        p_published_at: novidade.published_at,
      });
      if (error) throw error;
    },
    onSuccess: invalidar,
  });

  const apagar = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("admin_apagar_novidade", { p_id: id });
      if (error) throw error;
    },
    onSuccess: invalidar,
  });

  return {
    novidades: lista.data ?? [],
    isLoading: lista.isLoading,
    isError: lista.isError,
    error: lista.error as Error | null,
    refetch: lista.refetch,
    isFetching: lista.isFetching,
    salvar: salvar.mutateAsync,
    apagar: apagar.mutateAsync,
    gravando: salvar.isPending || apagar.isPending,
  };
}
