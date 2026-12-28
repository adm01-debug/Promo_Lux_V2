/**
 * Resolucao da organizacao de um pedido de enfileiramento.
 *
 * Extraida de `instagram-enqueue/index.ts:91-114` e
 * `web-scrape-enqueue/index.ts:69-90` (etapa E162, Q04-J2) sem mudar
 * comportamento. O problema que os testes agora cobrem: as duas edges usam
 * `service_role`, que ignora RLS. Sem checar o vinculo, um usuario autenticado
 * em qualquer organizacao enfileirava — e pagava — coleta de organizacao alheia.
 *
 * Respostas (identicas ao codigo anterior):
 *   - organizacao pedida e o usuario e membro     -> { ok: true, organization_id }
 *   - organizacao pedida e o usuario NAO e membro -> 403 not_a_member
 *   - erro ao checar o vinculo                    -> 500 membership_check_failed
 *   - nada pedido e nenhuma associacao            -> 403 no_organization
 *
 * Divergencia proposital preservada: sem organizacao no corpo, o
 * `instagram-enqueue` pega a primeira associacao direto da tabela, enquanto o
 * `web-scrape-enqueue` consulta antes a RPC `default_org_for_current_user`. Por
 * isso a busca do padrao fica num callback (`buscarPadrao`) — trocar um pelo
 * outro mudaria de qual organizacao a coleta e cobrada.
 */

export interface ClienteDeMembros {
  buscarMembro(
    userId: string,
    organizationId: string,
  ): Promise<{
    organization_id: string | null;
    error: { message: string } | null;
  }>;
  buscarPadrao(userId: string): Promise<{
    organization_id: string | null;
    error: { message: string } | null;
  }>;
}

export type ResultadoOrganizacao =
  | { ok: true; organization_id: string }
  | { ok: false; status: 403 | 500; error: string; details?: string };

export async function resolverOrganizacaoDoPedido(
  membros: ClienteDeMembros,
  userId: string,
  organizationIdPedida?: string | null,
): Promise<ResultadoOrganizacao> {
  const pedida = (organizationIdPedida ?? '').trim();

  if (pedida) {
    const { organization_id, error } = await membros.buscarMembro(userId, pedida);
    if (error) {
      return { ok: false, status: 500, error: 'membership_check_failed', details: error.message };
    }
    if (!organization_id) return { ok: false, status: 403, error: 'not_a_member' };
    return { ok: true, organization_id };
  }

  const { organization_id, error } = await membros.buscarPadrao(userId);
  if (error || !organization_id) {
    return {
      ok: false,
      status: 403,
      error: 'no_organization',
      ...(error ? { details: error.message } : {}),
    };
  }
  return { ok: true, organization_id };
}