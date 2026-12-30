-- E177 (I05-G7): grava em audit_logs quem baixou qual planilha, quando e quantas
-- linhas. O conteudo exportado nunca e gravado.
--
-- Volta atras: DROP FUNCTION public.registrar_exportacao(uuid, text, integer);
-- (as linhas ja gravadas ficam: audit_logs so aceita inclusao).

create or replace function public.registrar_exportacao(
  _org_id uuid,
  _tela text,
  _linhas integer default null  -- null = quantidade desconhecida
)
returns void
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null or not public.is_org_member(_org_id, v_actor) then
    raise exception 'sem acesso a esta empresa' using errcode = '42501';
  end if;

  insert into public.audit_logs
    (actor_id, table_name, record_id, action, organization_id, metadata)
  values
    (v_actor, 'exportacao_csv', _org_id, 'execute', _org_id,
     jsonb_build_object(
       'tipo', 'exportacao_csv',
       'tela', left(coalesce(_tela, ''), 120),
       'linhas', case when _linhas >= 0 then _linhas end
     ));
end
$fn$;

comment on function public.registrar_exportacao(uuid, text, integer) is
  'E177: registra em audit_logs um download de planilha (tela e numero de linhas, sem conteudo).';

revoke all on function public.registrar_exportacao(uuid, text, integer) from public, anon;
grant execute on function public.registrar_exportacao(uuid, text, integer) to authenticated, service_role;
