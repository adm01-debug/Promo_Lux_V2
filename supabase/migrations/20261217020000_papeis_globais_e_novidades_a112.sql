-- A-112: papéis globais e novidades do produto deixam de exigir intervenção técnica.
--
-- Causa: `public.user_roles` e `public.changelog_entries` só tinham policy de
-- escrita para `service_role` (`grep from('user_roles') src` = 0 e
-- `useChangelog.ts` só lê). Para promover alguém a administrador da plataforma
-- ou publicar uma novidade era preciso alguém com a chave mestra rodar SQL à
-- mão. Nenhuma tela do produto fazia isso.
--
-- Caminho escolhido: funções SECURITY DEFINER restritas a administrador da
-- plataforma, no padrão de `set_org_mfa_required`. As policies das tabelas
-- continuam fechadas: quem decide é a função, não a tabela — assim um bug de
-- policy não vira escalonamento de privilégio.

-- ---------------------------------------------------------------------------
-- 1. Papéis globais
-- ---------------------------------------------------------------------------

-- Lista os papéis globais com o e-mail de cada pessoa. Precisa de SECURITY
-- DEFINER porque `auth.users` não é legível pelo cliente.
CREATE OR REPLACE FUNCTION public.admin_listar_papeis_globais()
RETURNS TABLE (user_id uuid, email text, roles text[])
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;
  IF NOT public.has_role(_uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'somente administrador da plataforma' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT ur.user_id,
         u.email::text,
         array_agg(ur.role::text ORDER BY ur.role::text)
    FROM public.user_roles ur
    LEFT JOIN auth.users u ON u.id = ur.user_id
   GROUP BY ur.user_id, u.email
   ORDER BY u.email NULLS LAST;
END;
$function$;

-- Concede um papel global. Idempotente: conceder duas vezes não duplica linha.
CREATE OR REPLACE FUNCTION public.admin_conceder_papel_global(p_user_id uuid, p_role public.app_role)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;
  IF NOT public.has_role(_uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'somente administrador da plataforma' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user_id) THEN
    RAISE EXCEPTION 'usuario inexistente' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  SELECT p_user_id, p_role
   WHERE NOT EXISTS (
     SELECT 1 FROM public.user_roles WHERE user_id = p_user_id AND role = p_role
   );

  RETURN jsonb_build_object('user_id', p_user_id, 'role', p_role::text, 'granted', true);
END;
$function$;

-- Revoga um papel global, com duas travas contra trancar a plataforma do lado
-- de fora: ninguém revoga o próprio `admin`, e o último `admin` não sai.
CREATE OR REPLACE FUNCTION public.admin_revogar_papel_global(p_user_id uuid, p_role public.app_role)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _admins integer;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;
  IF NOT public.has_role(_uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'somente administrador da plataforma' USING ERRCODE = '42501';
  END IF;

  IF p_role = 'admin'::public.app_role THEN
    IF p_user_id = _uid THEN
      RAISE EXCEPTION 'nao e possivel revogar o proprio papel de administrador'
        USING ERRCODE = '42501';
    END IF;
    -- A trava só vale quando o alvo é de fato administrador: revogar `admin` de
    -- quem não tem o papel é inócuo e não deve virar erro de "ficaria sem
    -- administrador".
    IF EXISTS (
      SELECT 1 FROM public.user_roles
       WHERE user_id = p_user_id AND role = 'admin'::public.app_role
    ) THEN
      SELECT count(*) INTO _admins FROM public.user_roles WHERE role = 'admin'::public.app_role;
      IF _admins <= 1 THEN
        RAISE EXCEPTION 'a plataforma ficaria sem administrador' USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;

  DELETE FROM public.user_roles WHERE user_id = p_user_id AND role = p_role;

  RETURN jsonb_build_object('user_id', p_user_id, 'role', p_role::text, 'granted', false);
END;
$function$;

-- ---------------------------------------------------------------------------
-- 2. Novidades do produto
-- ---------------------------------------------------------------------------

-- Publica ou atualiza uma novidade. A chave é o `slug` (índice único), que é
-- também o que o front usa para marcar "já vi".
CREATE OR REPLACE FUNCTION public.admin_salvar_novidade(
  p_slug text,
  p_title text,
  p_body text DEFAULT '',
  p_category text DEFAULT 'feature',
  p_version text DEFAULT NULL,
  p_published_at timestamptz DEFAULT NULL
)
RETURNS public.changelog_entries
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _linha public.changelog_entries%ROWTYPE;
  _slug text := nullif(btrim(coalesce(p_slug, '')), '');
  _title text := nullif(btrim(coalesce(p_title, '')), '');
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;
  IF NOT public.has_role(_uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'somente administrador da plataforma' USING ERRCODE = '42501';
  END IF;
  IF _slug IS NULL OR _title IS NULL THEN
    RAISE EXCEPTION 'slug e titulo sao obrigatorios' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.changelog_entries (slug, title, body, category, version, published_at)
  VALUES (
    _slug,
    _title,
    coalesce(p_body, ''),
    coalesce(nullif(btrim(coalesce(p_category, '')), ''), 'feature'),
    nullif(btrim(coalesce(p_version, '')), ''),
    coalesce(p_published_at, now())
  )
  ON CONFLICT (slug) DO UPDATE
    SET title = excluded.title,
        body = excluded.body,
        category = excluded.category,
        version = excluded.version,
        published_at = excluded.published_at
  RETURNING * INTO _linha;

  RETURN _linha;
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_apagar_novidade(p_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;
  IF NOT public.has_role(_uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'somente administrador da plataforma' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.changelog_entries WHERE id = p_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'novidade inexistente' USING ERRCODE = 'P0002';
  END IF;

  RETURN jsonb_build_object('id', p_id, 'deleted', true);
END;
$function$;

-- ---------------------------------------------------------------------------
-- 3. Permissões: nenhuma das cinco é executável por anon.
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.admin_listar_papeis_globais() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_conceder_papel_global(uuid, public.app_role) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_revogar_papel_global(uuid, public.app_role) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_salvar_novidade(text, text, text, text, text, timestamptz) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_apagar_novidade(uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.admin_listar_papeis_globais() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_conceder_papel_global(uuid, public.app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_revogar_papel_global(uuid, public.app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_salvar_novidade(text, text, text, text, text, timestamptz) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_apagar_novidade(uuid) TO authenticated, service_role;
