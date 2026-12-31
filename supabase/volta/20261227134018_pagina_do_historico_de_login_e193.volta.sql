-- Desfazer da 20261227134018_pagina_do_historico_de_login (E193): recria read_login_attempts
-- original, de 4 argumentos, com o corpo e os acessos que a producao tem hoje
-- (anon NAO executa; authenticated e service_role executam).
\set ON_ERROR_STOP on
BEGIN;
-- A E193 troca a assinatura de 4 para 5 argumentos (o 5o com DEFAULT). Como
-- `CREATE OR REPLACE` nao substitui assinatura diferente, o overload de 5 tem
-- de sair ANTES: senao fica sobrecarga e a chamada de 4 argumentos cai na de 5.
DROP FUNCTION IF EXISTS public.read_login_attempts(uuid,integer,text,integer,integer);
CREATE OR REPLACE FUNCTION public.read_login_attempts(_org_id uuid, _horas integer DEFAULT 168, _resultado text DEFAULT NULL::text, _limite integer DEFAULT 200)
 RETURNS TABLE(id uuid, criado_em timestamp with time zone, ultima_em timestamp with time zone, email text, conta_existe boolean, ip text, user_agent text, metodo text, resultado text, repeticoes integer, total_sucesso bigint, total_falha bigint, total_bloqueado bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_plataforma boolean;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'sem sessao' USING ERRCODE = '42501';
  END IF;
  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode ler tentativas de login' USING ERRCODE = '42501';
  END IF;
  v_plataforma := public.has_role(auth.uid(), 'admin'::public.app_role);

  RETURN QUERY
  WITH visiveis AS (
    SELECT a.*
      FROM public.login_attempts a
     WHERE a.created_at >= now() - make_interval(hours => least(greatest(coalesce(_horas, 168), 1), 8760))
       AND (
         EXISTS (SELECT 1 FROM public.organization_members m
                  WHERE m.organization_id = _org_id AND m.user_id = a.user_id)
         OR (v_plataforma AND NOT EXISTS (
              SELECT 1 FROM public.organization_members m WHERE m.user_id = a.user_id))
       )
  ), totais AS (
    SELECT count(*) FILTER (WHERE v.resultado = 'sucesso') AS s,
           count(*) FILTER (WHERE v.resultado = 'falha') AS f,
           count(*) FILTER (WHERE v.resultado = 'bloqueado') AS b
      FROM visiveis v
  )
  SELECT v.id, v.created_at, v.ultima_em, v.email, v.user_id IS NOT NULL,
         v.ip, v.user_agent, v.metodo, v.resultado, v.repeticoes, t.s, t.f, t.b
    FROM visiveis v CROSS JOIN totais t
   WHERE _resultado IS NULL OR v.resultado = _resultado
   ORDER BY v.created_at DESC, v.id
   LIMIT least(greatest(coalesce(_limite, 200), 1), 500);
END;
$function$;
REVOKE ALL ON FUNCTION public.read_login_attempts(uuid,integer,text,integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.read_login_attempts(uuid,integer,text,integer) TO authenticated, service_role;
COMMIT;
