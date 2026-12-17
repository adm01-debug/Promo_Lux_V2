// Gate de rotas operacionais que o agendador E uma pessoa precisam abrir.
//
// Problema que este módulo resolve (A-086): rotas como `instagram-worker-health`
// e `email-poll-replies` só aceitavam `isCronAuthorized`. Os painéis do produto
// chamam as mesmas rotas com o JWT de quem clicou, então o botão existia na tela
// e devolvia 401 "unauthorized" em 100% dos cliques.
//
// Abrir para "qualquer autenticado" seria pior: essas rotas rodam com
// service_role e o payload tem dado de cliente (fila, dead-letter, credencial de
// caixa corporativa). Por isso o gate devolve o escopo junto com a decisão.

export type AcessoOperacional =
  | { tipo: "cron" }
  | { tipo: "usuario"; userId: string }
  | { tipo: "admin"; userId: string; orgIds: string[] }
  | { tipo: "negado"; status: 401 | 403; erro: string };

export interface DependenciasDeAcesso {
  /** `isCronAuthorized(req)` em produção. */
  ehCron: () => boolean;
  /** Resolve o usuário do JWT da requisição; `null` quando não há sessão válida. */
  usuarioDoToken: () => Promise<{ id: string } | null>;
}

/**
 * Agendador ou pessoa autenticada. Use quando a própria rota ainda vai conferir
 * o que aquela pessoa pode tocar (é o caso de `email-poll-replies`, que só
 * depois de ler o corpo sabe de qual conta se trata).
 */
export async function autorizarCronOuUsuario(
  deps: DependenciasDeAcesso,
): Promise<AcessoOperacional> {
  // O agendador é testado primeiro porque não tem usuário: resolver o JWT dele
  // custaria uma chamada à API de auth em todo tique do cron.
  if (deps.ehCron()) return { tipo: "cron" };

  const usuario = await deps.usuarioDoToken();
  if (!usuario) return { tipo: "negado", status: 401, erro: "unauthorized" };

  return { tipo: "usuario", userId: usuario.id };
}

/**
 * Agendador ou administrador de organização, já com a lista de organizações
 * administradas — o escopo que a rota deve aplicar nas consultas que rodam com
 * service_role (que ignora RLS).
 */
export async function autorizarCronOuAdmin(
  deps: DependenciasDeAcesso & {
    orgsAdministradas: (userId: string) => Promise<string[]>;
  },
): Promise<AcessoOperacional> {
  const acesso = await autorizarCronOuUsuario(deps);
  if (acesso.tipo !== "usuario") return acesso;

  const orgIds = await deps.orgsAdministradas(acesso.userId);
  if (orgIds.length === 0)
    return { tipo: "negado", status: 403, erro: "forbidden" };

  return { tipo: "admin", userId: acesso.userId, orgIds };
}
