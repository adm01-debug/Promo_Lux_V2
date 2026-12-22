CREATE OR REPLACE FUNCTION public.anexar_auditoria(p_tabela text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_rel regclass := to_regclass(format('public.%I', p_tabela));
begin
  if v_rel is null then
    raise exception 'anexar_auditoria: tabela public.% nao existe', p_tabela;
  end if;

  if not exists (
    select 1 from pg_attribute a
    where a.attrelid = v_rel
      and a.attname = 'id'
      and a.atttypid = 'uuid'::regtype
      and not a.attisdropped
  ) then
    raise exception
      'anexar_auditoria: public.% nao tem coluna id uuid; audit_logs.record_id e uuid NOT NULL', p_tabela;
  end if;

  execute format('drop trigger if exists %I on public.%I', 'trg_audit_' || p_tabela, p_tabela);
  execute format(
    'create trigger %I after insert or update or delete on public.%I for each row execute function public.log_audit_event_safe()',
    'trg_audit_' || p_tabela, p_tabela
  );
end;
$function$
