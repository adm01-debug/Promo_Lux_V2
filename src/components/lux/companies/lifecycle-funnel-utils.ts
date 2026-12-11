import { LIFECYCLE_STAGES, type LifecycleStage } from "@/components/lux/company-filters-utils";

/**
 * Contagem por estágio do funil. O banco grava `lead` como padrão, mas empresas
 * antigas (anteriores à migration 20261206180000) podem estar com `NULL`; elas
 * contam como `lead` para o total fechar com a lista.
 */
export const contarPorEstagio = (
  linhas: { lifecycleStage?: string | null }[],
): { value: LifecycleStage; count: number }[] => {
  const contagem = new Map<LifecycleStage, number>();
  for (const l of linhas) {
    const chave = (l.lifecycleStage ?? "lead") as LifecycleStage;
    contagem.set(chave, (contagem.get(chave) ?? 0) + 1);
  }
  return LIFECYCLE_STAGES.map((e) => ({ value: e.value, count: contagem.get(e.value) ?? 0 }));
};
