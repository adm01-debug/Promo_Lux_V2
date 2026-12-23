import { useMemo } from "react";
import { useDemo } from "@/contexts/demo-context";
import { useEmailTemplates } from "@/hooks/useEmailTemplates";
import {
  DEMO_TEMPLATES,
  recomendarConteudo,
  type ContentCandidate,
  type ContentTarget,
} from "@/lib/contentRecommendation";

/**
 * Recomenda conteúdo (I8) para um negócio a partir dos templates da própria
 * organização. É cálculo puro sobre o cache dos templates: não abre consulta
 * nova nem depende de `useQuery` (que exige QueryClientProvider nos testes).
 */
export function useRecommendedContent(target: ContentTarget | null) {
  const { isDemoMode } = useDemo();
  const { data: templates = [] } = useEmailTemplates();

  const candidatos: ContentCandidate[] = useMemo(
    () =>
      isDemoMode
        ? DEMO_TEMPLATES
        : templates.map((t) => ({
            id: t.id,
            name: t.name,
            category: t.category,
            subject: t.subject,
            usage_count: t.usage_count,
            last_used_at: t.last_used_at,
          })),
    [isDemoMode, templates],
  );

  const recomendacoes = useMemo(
    () => (target ? recomendarConteudo(target, candidatos) : []),
    [target, candidatos],
  );

  return { recomendacoes };
}
