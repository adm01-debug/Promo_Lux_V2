// Mapeamento comum entre a empresa do sistema e os CRMs externos
// (HubSpot, Salesforce, Pipedrive). Fica aqui, e nao dentro de cada edge, para
// que os tres mandem o mesmo conteudo e a diferenca fique so no transporte.

/** Campos do nosso `companies` que interessam a um CRM. */
export interface EmpresaParaCrm {
  id: string;
  name: string;
  website: string | null;
  phone: string | null;
  email: string | null;
  location: string | null;
  sector: string | null;
  description: string | null;
  employees: number | string | null;
  revenue: number | string | null;
  cnpj: string | null;
  linkedin_url: string | null;
  raw_data: Record<string, unknown> | null;
}

/**
 * O site é a chave natural usada para achar a empresa lá fora. Vem antes do
 * e-mail e do telefone porque é o único que não muda quando a pessoa de
 * contato muda.
 */
export function dominioDaEmpresa(
  empresa: Pick<EmpresaParaCrm, "website">,
): string | null {
  const site = (empresa.website ?? "").trim();
  if (!site) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(site) ? site : `https://${site}`);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    return host.includes(".") ? host : null;
  } catch {
    return null;
  }
}

/** Só o que é string com conteúdo; o resto vira `undefined` e some do corpo. */
export function textoOuVazio(valor: unknown): string | undefined {
  if (valor === null || valor === undefined) return undefined;
  const texto = String(valor).trim();
  return texto === "" ? undefined : texto;
}

/** Número inteiro sem centavos, como Salesforce e Pipedrive esperam. */
export function inteiroOuVazio(valor: unknown): number | undefined {
  if (valor === null || valor === undefined || valor === "") return undefined;
  const n = Number(valor);
  return Number.isFinite(n) ? Math.round(n) : undefined;
}

/** Remove as chaves indefinidas do corpo antes de enviar. */
export function semIndefinidos<T extends Record<string, unknown>>(obj: T): T {
  const saida = { ...obj } as Record<string, unknown>;
  for (const chave of Object.keys(saida)) {
    if (saida[chave] === undefined) delete saida[chave];
  }
  return saida as T;
}
