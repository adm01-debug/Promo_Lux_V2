import type { CnpjEnrichData } from "@/hooks/useCnpjEnrich";

/** Campos da empresa que o enriquecimento por CNPJ pode preencher. */
export interface EmpresaEnriquecivel {
  sector?: string | null;
  location?: string | null;
  email?: string | null;
  phone?: string | null;
  employees?: string | null;
}

/**
 * Campos que o retorno do provedor preenche numa empresa, sem sobrescrever o
 * que já está cadastrado: o dado digitado por uma pessoa vence o da base
 * pública. Fonte única usada tanto pelo botão da ficha quanto pelo
 * enriquecimento em massa da lista (A-113), para as duas telas não divergirem.
 */
export const camposDoEnriquecimento = (
  empresa: EmpresaEnriquecivel,
  resultado: CnpjEnrichData,
): Record<string, string> => {
  const patch: Record<string, string> = {};
  if (!empresa.sector && resultado.sector) {
    patch.sector = resultado.cnae_code
      ? `${resultado.sector} (CNAE ${resultado.cnae_code})`
      : resultado.sector;
  }
  if (!empresa.location && resultado.location)
    patch.location = resultado.location;
  if (!empresa.email && resultado.email) patch.email = resultado.email;
  if (!empresa.phone && resultado.phone) patch.phone = resultado.phone;
  if (!empresa.employees && resultado.size) patch.employees = resultado.size;
  return patch;
};
