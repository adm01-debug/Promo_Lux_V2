/**
 * Motivo que a edge devolveu no corpo do erro.
 *
 * `supabase.functions.invoke` lança em qualquer resposta não-2xx com a mensagem
 * genérica "Edge Function returned a non-2xx status code" — o corpo fica em
 * `error.context`, que é a `Response`. Sem ler esse corpo, quem clicasse veria
 * só a mensagem genérica; com a A-001/A-002 o motivo mais comum passou a ser
 * "não é administrador da plataforma", que precisa de explicação na tela.
 */
export async function motivoDaFalhaDaEdge(err: unknown): Promise<string | null> {
  const contexto = (err as { context?: unknown } | null)?.context as Response | undefined;
  if (!contexto || typeof contexto.json !== "function") return null;
  try {
    const corpo = (await (typeof contexto.clone === "function" ? contexto.clone() : contexto).json()) as
      | { reason?: unknown }
      | null;
    return typeof corpo?.reason === "string" ? corpo.reason : null;
  } catch {
    return null;
  }
}

/** Texto para o usuário final a partir do motivo da edge. */
export function mensagemDoMotivo(motivo: string | null, fallback: string): string {
  switch (motivo) {
    case "platform_admin_required":
      return "Esta verificação cria e apaga usuários de teste no banco, então só o administrador da plataforma pode rodá-la. Peça ao dono da conta.";
    case "platform_admin_check_failed":
      return "Não foi possível conferir seu papel agora. Tente de novo em alguns instantes.";
    case "missing_bearer_token":
    case "invalid_jwt":
      return "Sua sessão expirou. Entre de novo e tente outra vez.";
    default:
      return fallback;
  }
}
