/**
 * E015 / A-017 — quem participa de duas organizacoes nao pode gastar nem
 * falar em nome da errada.
 *
 * `default_org_for_current_user` devolve sempre a PRIMEIRA organizacao do
 * usuario (o banco nao conhece a organizacao ativa da tela). Por isso edge
 * que resolve a org so por ele atende na org errada quando o usuario tem
 * mais de uma: reveal pago cai na org errada, mensagem sai em nome da errada.
 *
 * Regra unica: o chamador informa `organization_id`; o vinculo e conferido
 * com `is_org_member`. SO na ausencia do parametro a padrao e usada. Se a
 * org informada nao for do usuario, recusa (403) — nunca cai na padrao.
 */
export type SupabaseRpc = {
  rpc: (
    fn: string,
    args?: Record<string, unknown>,
  ) => PromiseLike<{ data: unknown; error: { message?: string } | null }>;
};

export type OrgAtivaResultado =
  | { ok: true; organizationId: string }
  | {
      ok: false;
      erro: "org_nao_membro" | "sem_organizacao";
      mensagem: string;
    };

export async function resolverOrganizacaoAtiva(
  client: SupabaseRpc,
  userId: string,
  organizationId?: string | null,
): Promise<OrgAtivaResultado> {
  const pedida = (organizationId ?? "").trim();
  if (pedida) {
    const { data } = await client.rpc("is_org_member", {
      _org_id: pedida,
      _user_id: userId,
    });
    if (data === true) {
      return { ok: true, organizationId: pedida };
    }
    return {
      ok: false,
      erro: "org_nao_membro",
      mensagem: "Organizacao informada nao pertence ao usuario.",
    };
  }
  const { data } = await client.rpc("default_org_for_current_user");
  const padrao = typeof data === "string" && data.trim() ? data.trim() : null;
  if (!padrao) {
    return {
      ok: false,
      erro: "sem_organizacao",
      mensagem: "Usuario sem organizacao associada.",
    };
  }
  return { ok: true, organizationId: padrao };
}
