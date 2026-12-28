/**
 * Portao de organizacao do disparo de campanha (E168, Q04-J6).
 *
 * Etapa 031 (G12-1): o cliente de service_role ignora RLS, entao um membro de
 * qualquer organizacao disparava campanha de qualquer outra — ou de todas, se o
 * corpo viesse sem filtro. A regra passa a ser:
 *
 *  - cron (service_role): processa todas as organizacoes ativas, que e o certo;
 *  - usuario: precisa identificar a campanha e ter papel 'sdr' ou superior
 *    NAQUELA organizacao.
 *
 * Extraida daqui para ter prova: antes so' existia o codigo, nenhum teste
 * cobria os tres 403.
 */

export type ResultadoPortao =
  | { permitido: true }
  | { permitido: false; status: 403 | 404; erro: "forbidden_bulk_dispatch" | "campaign_not_found" | "forbidden_organization" };

export interface EntradaPortao {
  /** Chamada com service_role (cron), sem usuario. */
  ehServiceRole: boolean;
  /** `campaign_id` vindo do corpo. */
  campaignFilter: string | null | undefined;
  /** Organizacao dona da campanha, ou null quando nao existe. */
  organizacaoDaCampanha: string | null | undefined;
  /** Resultado de `has_org_role(..., 'sdr')`. */
  temPapelSdr: boolean;
}

export function decidirPortaoDeDisparo(entrada: EntradaPortao): ResultadoPortao {
  if (entrada.ehServiceRole) return { permitido: true };

  // Sem campanha explicita, um usuario dispararia o lote inteiro de todas as
  // organizacoes com um clique.
  if (!entrada.campaignFilter) {
    return { permitido: false, status: 403, erro: "forbidden_bulk_dispatch" };
  }

  if (!entrada.organizacaoDaCampanha) {
    return { permitido: false, status: 404, erro: "campaign_not_found" };
  }

  if (!entrada.temPapelSdr) {
    return { permitido: false, status: 403, erro: "forbidden_organization" };
  }

  return { permitido: true };
}
