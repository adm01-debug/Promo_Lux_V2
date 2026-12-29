import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { db } from "@/integrations/supabase/withOrg";
import { useAuth } from "@/contexts/auth-context";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { generateKey, sha256Hex } from "@/hooks/useApiKeys";
import { toast } from "@/lib/aviso";
import { exigirLinhaGravada } from "@/lib/write-guard";
import { RELATORIOS_BI, type RelatorioBI } from "@/lib/bi-embed";
import { traduzirErroTecnico } from "@/lib/mensagensDeErro";

/**
 * Tokens dos paineis de BI embutido (gap F8).
 *
 * O token em claro existe so no retorno de `createToken` — a tabela guarda o
 * hash SHA-256, igual a `api_keys`. Revogar e `active = false` (soft delete),
 * porque o admin precisa ver o historico de uso de um link que ja circulou.
 */
export interface BiEmbedToken {
  id: string;
  name: string;
  token_prefix: string;
  allowed_reports: string[];
  active: boolean;
  expires_at: string | null;
  last_used_at: string | null;
  views: number;
  created_at: string;
}

const TODOS_RELATORIOS = RELATORIOS_BI as readonly string[];

export function useBiEmbedTokens() {
  const { user } = useAuth();
  const { activeOrgId } = useActiveOrganization();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["bi_embed_tokens", user?.id, activeOrgId],
    enabled: !!user && !!activeOrgId,
    queryFn: async () => {
      const { data, error } = await db
        .from("bi_embed_tokens")
        .select(
          "id,name,token_prefix,allowed_reports,active,expires_at,last_used_at,views,created_at",
        )
        .is("deleted_at", null)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as BiEmbedToken[];
    },
  });

  const createToken = useMutation({
    mutationFn: async (input: {
      name: string;
      relatorios?: RelatorioBI[];
      expires_at?: string | null;
    }) => {
      const { full, prefix } = generateKey();
      const token_hash = await sha256Hex(full);
      const relatorios = input.relatorios?.length
        ? input.relatorios
        : [...TODOS_RELATORIOS];
      const { error } = await db.from("bi_embed_tokens").insert({
        name: input.name,
        token_prefix: prefix,
        token_hash,
        allowed_reports: relatorios,
        expires_at: input.expires_at ?? null,
      });
      if (error) throw error;
      return { full, relatorios };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bi_embed_tokens"] });
      toast.success("Link criado", {
        description: "Copie agora: ele nao aparece de novo.",
      });
    },
    onError: (e: Error) =>
      toast.error("Nao foi possivel criar o link", {
        description: traduzirErroTecnico(e),
      }),
  });

  const setAtivo = useMutation({
    mutationFn: async (input: { id: string; active: boolean }) => {
      const { data, error } = await db
        .from("bi_embed_tokens")
        .update({ active: input.active })
        .eq("id", input.id)
        .select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "So administradores podem revogar links.");
    },
    onSuccess: (_d, input) => {
      qc.invalidateQueries({ queryKey: ["bi_embed_tokens"] });
      toast.success(input.active ? "Link reativado" : "Link revogado");
    },
    onError: (e: Error) =>
      toast.error("Nao foi possivel alterar o link", {
        description: traduzirErroTecnico(e),
      }),
  });

  const deleteToken = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await db
        .from("bi_embed_tokens")
        .update({ deleted_at: new Date().toISOString(), active: false })
        .eq("id", id)
        .select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "So administradores podem excluir links.");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bi_embed_tokens"] });
      toast.success("Link excluido");
    },
    onError: (e: Error) =>
      toast.error("Nao foi possivel excluir o link", {
        description: traduzirErroTecnico(e),
      }),
  });

  return { ...query, createToken, setAtivo, deleteToken };
}
