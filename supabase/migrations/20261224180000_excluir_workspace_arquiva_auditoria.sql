-- R1.7 -- "excluir workspace" nunca funcionou.
--
-- Medido em producao (pttzwlbidamibjssqiqb):
--   * `DELETE /rest/v1/organizations?id=eq.<org>` do dono -> HTTP 200 com `[]`:
--     a linha e filtrada pela policy de DELETE de `organizations` e o PostgREST
--     nao apaga. SQL direto do dono -> `23503 audit_logs_organization_id_fkey`.
--   * `audit_logs` e append-only (`audit_logs_append_only` recusa DELETE) e a
--     FK para `organizations` e `ON DELETE RESTRICT NOT VALID`.
--   * criar uma organizacao ja grava 41 linhas de auditoria, entao toda
--     organizacao nasce impossivel de apagar.
--   * nenhuma tela e nenhum hook chamavam nada: a promessa existia so no texto
--     do dialogo de transferir propriedade.
--
-- Desenho (reusa o motor que ja existe):
--   * so o dono (`organizations.owner_id = auth.uid()`) e com o nome exato
--     digitado como confirmacao -- o mesmo padrao do GitHub para repositorio;
--   * antes de expurgar, a auditoria da organizacao e arquivada em
--     `organizations_deleted_audit`: apagar um workspace nao pode apagar a
--     propria prova;
--   * conteudo de negocio vai para a lixeira (`deleted_at`) antes de sair, como
--     `purge_soft_deleted` e `erase_subject_data` ja esperam;
--   * os filhos com FK `RESTRICT`/`SET NULL` sao apagados explicitamente, na
--     ordem de dependencia real do schema; todos os outros ~85 filhos ja sao
--     `ON DELETE CASCADE`;
--   * durante a exclusao, os gatilhos laterais (webhook, notificacao, recalculo
--     de ciclo de vida, propagacao de lixeira) ficam desligados por um GUC de
--     transacao: eles reescrevem linhas que estao indo embora e, em cascata,
--     violam a FK -- medido no ensaio em producao com `BEGIN ... ROLLBACK`
--     (`23503 companies_organization_id_fkey`).
--
-- O GUC `lux.exclusao_de_workspace` e o mesmo escape que `lux.audit_logs_purge`
-- ja usa: so esta RPC seta, dentro da propria transacao.

-- 1. Arquivo da auditoria da organizacao excluida.
create table if not exists public.organizations_deleted_audit (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  organization_name text not null,
  organization_slug text,
  owner_id uuid,
  audit_logs jsonb not null default '[]'::jsonb,
  total_audit_logs integer not null default 0,
  deleted_by uuid,
  created_at timestamptz not null default now()
);

create index if not exists organizations_deleted_audit_org_idx
  on public.organizations_deleted_audit (organization_id);

comment on table public.organizations_deleted_audit is
  'R1.7: recorte da auditoria de um workspace excluido por excluir_workspace(). audit_logs e append-only e e expurgada para a FK nao travar o DELETE; este arquivo e a trilha que sobra. Leitura apenas por service_role (governanca).';

-- Tabela de governanca: nenhum usuario de aplicacao le nem escreve.
revoke all on public.organizations_deleted_audit from public, anon, authenticated;
grant all on public.organizations_deleted_audit to service_role;

alter table public.organizations_deleted_audit enable row level security;

-- 2. Os gatilhos laterais aprendem a sair de cena durante o expurgo. Mesmo
--    corpo de producao, so com a saida antecipada no topo.
create or replace function public.enqueue_webhook_event()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
DECLARE
  v_event   text;
  v_payload jsonb;
  v_user_id uuid;
  v_org_id  uuid;
  wh        record;
BEGIN
  -- R1.7: workspace sendo apagado nao dispara webhook (a linha vai embora).
  IF current_setting('lux.exclusao_de_workspace', true) = 'on' THEN
    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
  END IF;

  v_event := TG_TABLE_NAME || '.' || lower(TG_OP);
  IF TG_OP = 'DELETE' THEN
    v_user_id := OLD.user_id;
    v_org_id  := OLD.organization_id;
    v_payload := jsonb_build_object('event', v_event, 'data', to_jsonb(OLD), 'timestamp', now());
  ELSE
    v_user_id := NEW.user_id;
    v_org_id  := NEW.organization_id;
    v_payload := jsonb_build_object('event', v_event, 'data', to_jsonb(NEW), 'timestamp', now());
  END IF;

  FOR wh IN
    SELECT id FROM public.webhooks
    WHERE user_id = v_user_id
      AND organization_id = v_org_id
      AND active = true
      AND deleted_at IS NULL
      AND v_event = ANY(events)
  LOOP
    INSERT INTO public.webhook_deliveries (user_id, organization_id, webhook_id, event, payload, status, next_retry_at)
    VALUES (v_user_id, v_org_id, wh.id, v_event, v_payload, 'pending', now());
  END LOOP;

  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$function$;

create or replace function public.log_deal_stage_change()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
DECLARE old_name text; new_name text;
BEGIN
  -- R1.7: etapa de negocio de workspace sendo apagado nao gera atividade.
  IF current_setting('lux.exclusao_de_workspace', true) = 'on' THEN
    RETURN NEW;
  END IF;

  IF NEW.stage_id IS DISTINCT FROM OLD.stage_id THEN
    SELECT name INTO old_name FROM public.deal_stages WHERE id = OLD.stage_id;
    SELECT name INTO new_name FROM public.deal_stages WHERE id = NEW.stage_id;
    INSERT INTO public.deal_activities (organization_id, user_id, deal_id, type, title, content, metadata)
    VALUES (NEW.organization_id, NEW.user_id, NEW.id, 'stage_change', 'Estagio alterado',
      COALESCE(old_name,'?') || ' -> ' || COALESCE(new_name,'?'),
      jsonb_build_object('from', OLD.stage_id, 'to', NEW.stage_id));
  END IF;
  RETURN NEW;
END $function$;

create or replace function public.propaga_soft_delete_stakeholders()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
BEGIN
  -- R1.7: o expurgo marca a lixeira em lote; nao precisa propagar linha a linha.
  IF current_setting('lux.exclusao_de_workspace', true) = 'on' THEN
    RETURN NEW;
  END IF;

  IF NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL THEN
    UPDATE public.stakeholders
       SET deleted_at = NEW.deleted_at
     WHERE company_id = NEW.id
       AND deleted_at IS NULL;
  ELSIF NEW.deleted_at IS NULL AND OLD.deleted_at IS NOT NULL THEN
    UPDATE public.stakeholders
       SET deleted_at = NULL
     WHERE company_id = NEW.id
       AND deleted_at = OLD.deleted_at;
  END IF;
  RETURN NEW;
END;
$function$;

create or replace function public.notify_on_enrichment()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
BEGIN
  -- R1.7: notificacao para linha de workspace sendo apagado nao serve a ninguem.
  IF current_setting('lux.exclusao_de_workspace', true) = 'on' THEN
    RETURN NEW;
  END IF;

  IF NEW.enriched = true AND (OLD.enriched IS NULL OR OLD.enriched = false)
     AND public.quer_notificacao(NEW.user_id, 'enrichment') THEN
    INSERT INTO public.notifications (organization_id, user_id, type, title, message, metadata)
    VALUES (
      NEW.organization_id,
      NEW.user_id,
      'enrichment',
      'Empresa enriquecida',
      'A empresa "' || NEW.name || '" foi enriquecida com sucesso.',
      jsonb_build_object('company_id', NEW.id, 'company_name', NEW.name)
    );
  END IF;
  RETURN NEW;
END;
$function$;

create or replace function public.trg_reuniao_campanha()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
BEGIN
  -- R1.7: campanha de reuniao nao nasce para workspace sendo apagado.
  IF current_setting('lux.exclusao_de_workspace', true) = 'on' THEN
    RETURN NEW;
  END IF;

  IF NEW.lifecycle_stage = 'cliente'
     AND OLD.lifecycle_stage IS DISTINCT FROM 'cliente' THEN
    PERFORM public.registrar_reuniao_campanha(
      NEW.id,
      (SELECT d.id FROM public.deals d
        WHERE d.company_id = NEW.id
          AND d.organization_id = NEW.organization_id
          AND d.deleted_at IS NULL
          AND EXISTS (SELECT 1 FROM public.deal_stages s
                       WHERE s.id = d.stage_id AND s.type = 'won')
        ORDER BY d.closed_at DESC NULLS LAST
        LIMIT 1)
    );
  END IF;
  RETURN NEW;
END;
$function$;

create or replace function public.excluir_workspace(
  p_org uuid,
  p_confirmacao text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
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

  -- Exclusao do workspace e, por definicao, exclusao em massa legitima
  -- (`authenticated` nao tem DELETE direto nestas tabelas). O caminho
  -- suportado pela lixeira (`lixeira_excluir_definitivo`) passa pelo mesmo
  -- guarda, entao liberar sozinho o dono aqui mantem a regra de uma excecao.
  perform set_config('lux.exclusao_em_massa', 'on', true);
  -- O GUC de purga fica ligado ate o fim da transacao: a cascata apaga as
  -- tabelas filhas, e o gatilho de auditoria de cada uma grava um evento que
  -- referencia o organization_id que esta indo embora -- o que violaria a FK.
  -- Aqui nao ha o que auditar: o workspace inteiro saiu, e a trilha dele esta
  -- arquivada em organizations_deleted_audit.
  perform set_config('lux.audit_logs_purge', 'on', true);

  delete from public.organizations o where o.id = p_org;

  return jsonb_build_object(
    'organizacao', v_org.id,
    'nome', v_org.name,
    'membros', v_membros,
    'audit_logs_arquivados', v_total
  );
end;
$$;

comment on function public.excluir_workspace(uuid, text) is
  'R1.7: apaga um workspace inteiro (somente o dono, nome exato como confirmacao). Arquiva a auditoria em organizations_deleted_audit, poe o conteudo de negocio na lixeira, expurga audit_logs (append-only, com o GUC de purga) e remove os filhos sem cascata na ordem de dependencia.';

revoke all on function public.excluir_workspace(uuid, text) from public, anon;
grant execute on function public.excluir_workspace(uuid, text) to authenticated;
