CREATE OR REPLACE FUNCTION public.lead_score_bruto_stakeholder(_stakeholder_id uuid, _pesos jsonb)
 RETURNS numeric
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce((_pesos ->> 'cargo_decisor')::numeric, 0) * f.cargo_decisor
       + coalesce((_pesos ->> 'cargo_gestor')::numeric, 0) * f.cargo_gestor
       + coalesce((_pesos ->> 'cargo_operacional')::numeric, 0) * f.cargo_operacional
       + coalesce((_pesos ->> 'tem_email')::numeric, 0) * f.tem_email
       + coalesce((_pesos ->> 'tem_telefone')::numeric, 0) * f.tem_telefone
       + coalesce((_pesos ->> 'tem_linkedin')::numeric, 0) * f.tem_linkedin
       + coalesce((_pesos ->> 'contato_30d')::numeric, 0) * f.contato_30d
       + coalesce((_pesos ->> 'confianca')::numeric, 0) * f.confianca
       + coalesce((_pesos ->> 'rede_ampla')::numeric, 0) * f.rede_ampla
    from public.lead_score_features(_stakeholder_id) f;
$function$
