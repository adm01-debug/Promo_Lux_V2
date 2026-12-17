// Quem pode disparar a sincronização manual de uma caixa de e-mail (A-086).
//
// A rota `email-poll-replies` só aceitava o agendador, então o botão
// "sincronizar respostas" do painel de integrações devolvia 401 para todo mundo.
// Liberar a rota para qualquer autenticado seria vazamento: ela roda com
// service_role e lê credencial de caixa corporativa.
//
// A regra espelha a policy de UPDATE de `email_accounts` — polling mexe no
// estado de sincronização da conta, não é leitura:
//   scope_type = 'user'         → só o dono da conta
//   scope_type = 'organization' → só administrador daquela organização

export interface ContaDeEmail {
  id: string;
  scope_type: string | null;
  user_id: string | null;
  organization_id: string | null;
}

export type PermissaoDeConta =
  { permitido: true } | { permitido: false; erro: string };

export function podeSincronizarConta(
  conta: ContaDeEmail | null,
  userId: string,
  orgIdsAdministradas: readonly string[],
): PermissaoDeConta {
  if (!conta) {
    // A RLS de SELECT já esconde conta de outra organização: nada encontrado
    // significa "não é sua".
    return { permitido: false, erro: "conta_nao_encontrada" };
  }
  if (conta.scope_type === "organization") {
    return conta.organization_id &&
      orgIdsAdministradas.includes(conta.organization_id)
      ? { permitido: true }
      : { permitido: false, erro: "apenas_admin_da_organizacao" };
  }
  return conta.user_id === userId
    ? { permitido: true }
    : { permitido: false, erro: "conta_de_outro_usuario" };
}
