CREATE OR REPLACE FUNCTION public.excluir_workspace(p_org uuid, p_confirmacao text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_org public.organizations%rowtype;
  v_audit jsonb;
  v_total integer;
  v_membros integer;
begin
  if v_uid is null then
    raise exception 'sem sessao' using errcode = '42501';
  end if;

  select * into v_org from public.organizations where id = p_org;
  if not found then
    raise exception 'workspace nao encontrado' using errcode = '22023';
  end if;

  if v_org.owner_id is distinct from v_uid then
    raise exception 'somente o dono do workspace pode excluir' using errcode = '42501';
  end if;

  -- Confirmacao digitada: o nome exato do workspace.
  if coalesce(btrim(p_confirmacao), '') <> v_org.name then
    raise exception 'para excluir, digite o nome exato do workspace' using errcode = '22023';
  end if;

  -- Interruptor de expurgo. Em cascata o `DELETE` de `organizations` dispara
  -- gatilhos que reescrevem dados: `trg_wh_*` insere em `webhook_deliveries`,
  -- `trg_deal_ciclo_de_vida` recalcula a empresa, `propaga_soft_delete` marca
  -- contatos, `trg_companies_reuniao_campanha` abre campanha -- tudo em cima de
  -- linhas que estao indo embora, e as que ainda existem violam a FK. Todas as
  -- funcoes abaixo aceitam este GUC de transacao como saida antecipada.
  perform set_config('lux.exclusao_de_workspace', 'on', true);
  perform set_config('lux.audit_logs_purge', 'on', true);

  -- Auditoria: arquiva antes de expurgar. `audit_logs` e append-only
  -- (`audit_logs_append_only()`), por isso o corpo e copiado aqui e o expurgo
  -- so passa com o GUC que `prune_audit_logs()` tambem usa.
  select coalesce(jsonb_agg(to_jsonb(a) order by a.created_at), '[]'::jsonb), count(*)
    into v_audit, v_total
    from public.audit_logs a
   where a.organization_id = p_org;

  select count(*) into v_membros
    from public.organization_members m
   where m.organization_id = p_org;


  insert into public.organizations_deleted_audit (
    organization_id, organization_name, organization_slug, owner_id,
    audit_logs, total_audit_logs, deleted_by
  ) values (
    v_org.id, v_org.name, v_org.slug, v_org.owner_id,
    v_audit, v_total, v_uid
  );

  delete from public.audit_logs where organization_id = p_org;

  -- Conteudo de negocio: vai para a lixeira antes, porque e o que o produto
  -- oferece para restaurar/expurgar (purge_soft_deleted) e o que mais depende
  -- das linhas que estao sendo apagadas. So o que ainda nao estava na lixeira.
  -- A lixeira (`enforce_soft_delete_admin_only`) ja sabe que a exclusao do
  -- workspace e do dono: o GUC e a saida antecipada dela nesta migration.
  update public.companies    set deleted_at = now() where organization_id = p_org and deleted_at is null;
  update public.deals        set deleted_at = now() where organization_id = p_org and deleted_at is null;
  update public.campaigns    set deleted_at = now() where organization_id = p_org and deleted_at is null;
  update public.workflows    set deleted_at = now() where organization_id = p_org and deleted_at is null;
  update public.stakeholders set deleted_at = now() where organization_id = p_org and deleted_at is null;
  update public.email_accounts set deleted_at = now() where organization_id = p_org and deleted_at is null;
  update public.api_keys     set deleted_at = now() where organization_id = p_org and deleted_at is null;
  update public.webhooks     set deleted_at = now() where organization_id = p_org and deleted_at is null;

  -- Perfil dos membros que so existiam neste workspace (dado pessoal sem uso
  -- depois da exclusao; o mesmo tratamento de erase_subject_data).
  delete from public.profiles p
   where p.id in (
           select m.user_id from public.organization_members m
            where m.organization_id = p_org
         )
     and not exists (
           select 1 from public.organization_members m2
            where m2.user_id = p.id and m2.organization_id <> p_org
         );

  -- Restricao sem cascata que sobra. Ordem = ordem de dependencia real do
  -- schema (cada tabela sai antes das que ela referencia); todo o resto dos
  -- filhos e `ON DELETE CASCADE`. `client_error_reports` e `ON DELETE SET NULL`
  -- e fica orfao sem serventia: relato de erro do cliente daquele workspace.
  delete from public.companies     c where c.organization_id = p_org;
  delete from public.deals         d where d.organization_id = p_org;
  delete from public.deal_stages   s where s.organization_id = p_org;
  delete from public.deal_lost_reasons r where r.organization_id = p_org;
  delete from public.stakeholders  s where s.organization_id = p_org;
  delete from public.campaigns     c where c.organization_id = p_org;
  delete from public.workflows     w where w.organization_id = p_org;
  delete from public.email_accounts e where e.organization_id = p_org;
  delete from public.api_keys      k where k.organization_id = p_org;
  delete from public.webhooks      h where h.organization_id = p_org;
  delete from public.ipc_config    i where i.organization_id = p_org;
  delete from public.lusha_contacts l where l.organization_id = p_org;
  delete from public.feature_flags f where f.organization_id = p_org;
  delete from public.client_error_reports r where r.organization_id = p_org;

  raise warning 'ANTES_ORG_LOGS=%', (select count(*) from public.audit_logs where organization_id = p_org);
    raise warning 'GUC_PURGE=[%]', current_setting('lux.audit_logs_purge', true);
    raise warning 'DELETES: % % % %', 
      (select count(*) from public.companies where organization_id = p_org),
      (select count(*) from public.deals where organization_id = p_org),
      (select count(*) from public.stakeholders where organization_id = p_org),
      (select count(*) from public.api_keys where organization_id = p_org);
  delete from public.organizations o where o.id = p_org and (select count(*) from public.audit_logs where organization_id = p_org) = 0;

  -- Exclusao do workspace e, por definicao, exclusao em massa legitima
  -- (`authenticated` nao tem DELETE direto nestas tabelas). O caminho
  -- suportado pela lixeira (`lixeira_excluir_definitivo`) passa pelo mesmo
  -- guarda, entao liberar sozinho o dono aqui mantem a regra de uma excecao.
  perform set_config('lux.exclusao_em_massa', 'on', true);
  raise warning 'RPC_MARCA_XYZ';
  -- O GUC de purga fica ligado ate o fim da transacao: a cascata apaga as
  -- tabelas filhas, e o gatilho de auditoria de cada uma grava um evento que
  -- referencia o organization_id que esta indo embora -- o que violaria a FK.
  -- Aqui nao ha o que auditar: o workspace inteiro saiu, e a trilha dele esta
  -- arquivada em organizations_deleted_audit.
  perform set_config('lux.exclusao_de_workspace', 'off', true);

  return jsonb_build_object(
    'organizacao', v_org.id,
    'nome', v_org.name,
    'membros', v_membros,
    'audit_logs_arquivados', v_total
  );
end;
$function$
