/**
 * F01-F33: o botão "Entrar com Google" só pode aparecer onde o provedor
 * realmente est? ligado no projeto Supabase. Em produ??o
 * `external_google_enabled = false` (lido em 2026-12-25): o botão levava a um
 * erro em vez de entrar. A visibilidade fica sob `VITE_GOOGLE_LOGIN_ENABLED`,
 * então ligar o Google no painel é só cadastrar a variável e publicar.
 */
export function loginGoogleHabilitado(): boolean {
  return (
    import.meta.env.VITE_GOOGLE_LOGIN_ENABLED?.trim().toLowerCase() === "true"
  );
}
