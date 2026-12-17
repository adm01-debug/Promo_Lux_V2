import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Papéis da plataforma — espelha o enum `public.app_role`. */
export const PAPEIS_GLOBAIS = ["admin", "manager", "sdr", "viewer"] as const;
export type PapelGlobal = (typeof PAPEIS_GLOBAIS)[number];

export const ROTULO_DO_PAPEL: Record<PapelGlobal, string> = {
  admin: "Administrador",
  manager: "Gerente",
  sdr: "SDR",
  viewer: "Leitura",
};

export interface UsuarioComPapeis {
  user_id: string;
  email: string;
  roles: PapelGlobal[];
}

export const CHAVE_PAPEIS_GLOBAIS = "admin-papeis-globais";

/**
 * A-112 — `public.user_roles` não tinha nenhuma tela: conceder ou revogar papel
 * global exigia SQL manual no banco. As três RPCs
 * (`admin_listar_papeis_globais`, `admin_conceder_papel_global`,
 * `admin_revogar_papel_global`) são `SECURITY DEFINER` e só respondem a
 * `has_role(auth.uid(), 'admin')`; a listagem lê `auth.users`, que o cliente não
 * alcança.
 *
 * O banco é quem recusa: revogar o próprio `admin` e deixar a plataforma sem
 * nenhum administrador voltam como erro, e a tela apenas mostra a mensagem.
 */
export function usePapeisGlobais(habilitado = true) {
  const queryClient = useQueryClient();

  const lista = useQuery<UsuarioComPapeis[]>({
    queryKey: [CHAVE_PAPEIS_GLOBAIS],
    enabled: habilitado,
    staleTime: 30_000,
    // 42501 (não é administrador da plataforma) não melhora com retentativa.
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_listar_papeis_globais");
      if (error) throw error;
      return ((data ?? []) as UsuarioComPapeis[]).map((linha) => ({
        user_id: linha.user_id,
        email: linha.email,
        roles: (linha.roles ?? []) as PapelGlobal[],
      }));
    },
  });

  const invalidar = () => {
    void queryClient.invalidateQueries({ queryKey: [CHAVE_PAPEIS_GLOBAIS] });
  };

  const conceder = useMutation({
    mutationFn: async ({ userId, papel }: { userId: string; papel: PapelGlobal }) => {
      const { error } = await supabase.rpc("admin_conceder_papel_global", {
        p_user_id: userId,
        p_role: papel,
      });
      if (error) throw error;
    },
    onSuccess: invalidar,
  });

  const revogar = useMutation({
    mutationFn: async ({ userId, papel }: { userId: string; papel: PapelGlobal }) => {
      const { error } = await supabase.rpc("admin_revogar_papel_global", {
        p_user_id: userId,
        p_role: papel,
      });
      if (error) throw error;
    },
    onSuccess: invalidar,
  });

  return {
    usuarios: lista.data ?? [],
    isLoading: lista.isLoading,
    isError: lista.isError,
    error: lista.error as Error | null,
    refetch: lista.refetch,
    isFetching: lista.isFetching,
    conceder: conceder.mutateAsync,
    revogar: revogar.mutateAsync,
    gravando: conceder.isPending || revogar.isPending,
  };
}
