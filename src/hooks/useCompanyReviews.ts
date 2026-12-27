import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { toast } from "@/lib/aviso";

export interface CompanyReview {
  id: string;
  company_id: string;
  external_id: string | null;
  author_name: string | null;
  author_avatar: string | null;
  rating: number | null;
  comment: string | null;
  owner_response: string | null;
  reviewed_at: string | null;
  raw_data: unknown;
  created_at: string;
}

export const useCompanyReviews = (companyId: string | null, pageSize = 10) => {
  return useQuery({
    queryKey: ["company-reviews", companyId, pageSize],
    enabled: !!companyId,
    queryFn: async (): Promise<CompanyReview[]> => {
      const { data, error } = await supabase
        .from("company_reviews")
        .select("*")
        .eq("company_id", companyId!)
        .order("reviewed_at", { ascending: false, nullsFirst: false })
        .limit(pageSize);
      if (error) throw error;
      return (data ?? []) as CompanyReview[];
    },
  });
};
/** Campos editáveis de uma avaliação cadastrada à mão (não vem do Google). */
export interface CompanyReviewInput {
  author_name: string | null;
  rating: number | null;
  comment: string | null;
}

const validarEntrada = (input: CompanyReviewInput): CompanyReviewInput => {
  const rating = input.rating;
  if (rating != null && (!Number.isFinite(rating) || rating < 1 || rating > 5)) {
    throw new Error("A nota precisa estar entre 1 e 5 estrelas.");
  }
  return {
    author_name: input.author_name?.trim() || null,
    rating: rating == null ? null : Math.round(rating * 10) / 10,
    comment: input.comment?.trim() || null,
  };
};

/**
 * Escrita de avaliações. A tabela nasceu para guardar o que a raspagem do
 * Google traz, mas nenhum código inseria nada — a aba de avaliações da empresa
 * ficava sempre vazia. Aqui o time registra o que ouviu do cliente (call,
 * e-mail, pesquisa) e isso passa a valer como avaliação da empresa.
 *
 * `organization_id` é injetado pelo wrapper `db` (withOrg); a RLS exige
 * vínculo do usuário com a organização.
 */
export function useCompanyReviewMutations(companyId: string | null) {
  const qc = useQueryClient();
  const invalidar = () => qc.invalidateQueries({ queryKey: ["company-reviews"] });

  const criar = useMutation({
    mutationFn: async (input: CompanyReviewInput) => {
      if (!companyId) throw new Error("Empresa não selecionada.");
      const valores = validarEntrada(input);
      const { data, error } = await db
        .from("company_reviews")
        .insert([{
          company_id: companyId,
          reviewed_at: new Date().toISOString(),
          external_id: null,
          ...valores,
        }] as never)
        .select("id");
      if (error) throw error;
      return (data ?? []) as Array<{ id: string }>;
    },
    onSuccess: () => {
      invalidar();
      toast.success("Avaliação registrada.");
    },
    onError: (e: Error) => toast.error(e.message || "Não foi possível salvar a avaliação."),
  });

  const atualizar = useMutation({
    mutationFn: async ({ id, ...input }: CompanyReviewInput & { id: string }) => {
      const valores = validarEntrada(input);
      const { error } = await db.from("company_reviews").update(valores as never).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidar();
      toast.success("Avaliação atualizada.");
    },
    onError: (e: Error) => toast.error(e.message || "Não foi possível atualizar a avaliação."),
  });

  const excluir = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db.from("company_reviews").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidar();
      toast.success("Avaliação removida.");
    },
    onError: (e: Error) => toast.error(e.message || "Não foi possível remover a avaliação."),
  });

  return { criar, atualizar, excluir };
}