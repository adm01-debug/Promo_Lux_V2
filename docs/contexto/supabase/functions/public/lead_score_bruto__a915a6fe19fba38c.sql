CREATE OR REPLACE FUNCTION public.lead_score_bruto(_org_id uuid, _pesos jsonb)
 RETURNS TABLE(y integer, bruto numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select a.y,
         coalesce((_pesos ->> 'cargo_decisor')::numeric, 0) * a.cargo_decisor
       + coalesce((_pesos ->> 'cargo_gestor')::numeric, 0) * a.cargo_gestor
       + coalesce((_pesos ->> 'cargo_operacional')::numeric, 0) * a.cargo_operacional
       + coalesce((_pesos ->> 'tem_email')::numeric, 0) * a.tem_email
       + coalesce((_pesos ->> 'tem_telefone')::numeric, 0) * a.tem_telefone
       + coalesce((_pesos ->> 'tem_linkedin')::numeric, 0) * a.tem_linkedin
       + coalesce((_pesos ->> 'contato_30d')::numeric, 0) * a.contato_30d
       + coalesce((_pesos ->> 'confianca')::numeric, 0) * a.confianca
       + coalesce((_pesos ->> 'rede_ampla')::numeric, 0) * a.rede_ampla
    from public.lead_score_amostra(_org_id) a;
$function$
