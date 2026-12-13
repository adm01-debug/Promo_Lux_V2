/**
 * G6 — mapeamento puro (sem rede) usado pela `hubspot-sync`.
 *
 * Fica separado do `index.ts` porque `Deno.serve` roda no import: aqui da para
 * testar a decisao (nome completo, props do contato, acao pedida) sem subir
 * servidor nem mockar fetch.
 */

export interface HubContactProps {
  email?: string;
  firstname?: string;
  lastname?: string;
  phone?: string;
  jobtitle?: string;
  hs_linkedin_url?: string;
}

/** `action` desconhecida cai no comportamento historico (push). */
export function normalizarAcao(bruta: unknown): "push" | "pull" | "both" {
  const valor = typeof bruta === "string" ? bruta.trim().toLowerCase() : "";
  if (valor === "pull" || valor === "both") return valor;
  return "push";
}

/** HubSpot espera firstname/lastname; o LUX guarda o nome completo. */
export function partirNomeCompleto(
  nome: string | null | undefined,
): { firstname?: string; lastname?: string } {
  const partes = (nome ?? "").trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return {};
  if (partes.length === 1) return { firstname: partes[0] };
  return { firstname: partes[0], lastname: partes.slice(1).join(" ") };
}

export function buildContactProps(stakeholder: Record<string, unknown>): HubContactProps {
  const nome = partirNomeCompleto(stakeholder.full_name as string | null | undefined);
  const props: HubContactProps = {
    email: (stakeholder.email as string | null | undefined)?.trim().toLowerCase() || undefined,
    firstname: nome.firstname,
    lastname: nome.lastname,
    phone: (stakeholder.phone as string | null | undefined) || undefined,
    jobtitle: (stakeholder.role as string | null | undefined) || undefined,
    hs_linkedin_url: (stakeholder.linkedin_url as string | null | undefined) || undefined,
  };
  Object.keys(props).forEach((k) => {
    if ((props as Record<string, unknown>)[k] === undefined) delete (props as Record<string, unknown>)[k];
  });
  return props;
}