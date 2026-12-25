/**
 * F01-F33: o bot?o "Entrar com Google" s? pode aparecer onde o provedor
 * realmente est? ligado no projeto Supabase. Em produ??o
 * `external_google_enabled = false` (lido em 2026-12-25): o bot?o levava a um
 * erro em vez de entrar. A visibilidade fica sob `VITE_GOOGLE_LOGIN_ENABLED`,
 * ent?o ligar o Google no painel ? s? cadastrar a vari?vel e publicar.
 */
export function loginGoogleHabilitado(): boolean {
  return (
    import.meta.env.VITE_GOOGLE_LOGIN_ENABLED?.trim().toLowerCase() === "true"
  );
}
