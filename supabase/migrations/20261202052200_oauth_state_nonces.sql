-- Etapa 164 (achado G18-4): o nonce do fluxo de conexao de caixa de e-mail era
-- gerado (`email-oauth-connect/index.ts`) e nunca guardado — o retorno
-- (`email-oauth-callback`) so comparava `stateParts[0] === userId`, valor que
-- quem monta o link escolhe. A protecao contra induzir a vitima a conectar a
-- caixa errada (CSRF de OAuth) nao estava de pe.
--
-- Esta tabela e o estado temporario do fluxo: uma linha por tentativa, prazo de
-- 10 minutos, APAGADA no retorno (uso unico de verdade). O `DELETE ...
-- RETURNING` do callback e a propria validacao.
--
-- Por que nao reaproveitar `idempotency_keys` (a outra opcao do plano):
--   * `response_body` e `status_code` sao NOT NULL e nao tem significado aqui;
--   * a tabela guarda resposta de API por 24 h, prazo errado para um nonce;
--   * ela esta no centro da divergencia da etapa 008 (`organization_id` existe
--     nas migrations 20260513165326 e NAO no banco real, porque a criacao
--     idempotente de 20260513140150 veio antes e a segunda virou no-op). Amarrar
--     autenticacao a uma tabela cujo schema versionado nao bate com o banco
--     seria trocar um problema por outro.
--
-- Sem policy nenhuma: RLS ligada e nenhuma concessao a `anon`/`authenticated`
-- significa que SO as edge functions (service_role, que ignora RLS) leem e
-- escrevem. O usuario nunca precisa ver a propria linha.

CREATE TABLE IF NOT EXISTS public.oauth_state_nonces (
  nonce text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('gmail', 'outlook')),
  scope_type text NOT NULL CHECK (scope_type IN ('user', 'organization')),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '10 minutes')
);

-- A limpeza de vencidos roda no proprio `email-oauth-connect` (o fluxo e raro e
-- a tabela e minuscula); este indice e o que esse DELETE usa.
CREATE INDEX IF NOT EXISTS idx_oauth_state_nonces_user_expires
  ON public.oauth_state_nonces (user_id, expires_at);

ALTER TABLE public.oauth_state_nonces ENABLE ROW LEVEL SECURITY;

GRANT ALL ON public.oauth_state_nonces TO service_role;

COMMENT ON TABLE public.oauth_state_nonces IS
  'Etapa 164: nonce de uso unico do fluxo OAuth de e-mail (10 min). Apagado no callback; so service_role acessa.';
