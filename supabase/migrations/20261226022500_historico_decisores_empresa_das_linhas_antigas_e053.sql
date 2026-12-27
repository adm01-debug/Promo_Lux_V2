-- E053 (A-183): preenche a empresa nas linhas antigas do historico de busca de
-- decisores. A tela le so a empresa ativa; linha com organization_id nulo nunca
-- aparece.
--
-- So preenche quando nao ha o que adivinhar: o usuario tem um unico vinculo
-- (contando os removidos) e ele esta ativo, ou o usuario e o dono da empresa.
-- Os demais casos continuam nulos.
--
-- Volta atras (as linhas preenchidas ficam marcadas em metadata):
--   ALTER TABLE public.lusha_dm_search_history DISABLE TRIGGER trg_lusha_dm_hist_updated;
--   UPDATE public.lusha_dm_search_history
--      SET organization_id = NULL, metadata = metadata - 'empresa_preenchida_por'
--    WHERE metadata->>'empresa_preenchida_por' = 'E053';
--   ALTER TABLE public.lusha_dm_search_history ENABLE TRIGGER trg_lusha_dm_hist_updated;

DO $$
DECLARE
  _preenchidas integer;
  _sem_empresa integer;
BEGIN
  -- O gatilho trocaria updated_at, que a tela mostra como o fim da busca.
  ALTER TABLE public.lusha_dm_search_history DISABLE TRIGGER trg_lusha_dm_hist_updated;

  WITH vinculo_unico AS (
    SELECT m.user_id, (array_agg(m.organization_id))[1] AS organization_id
      FROM public.organization_members m
      JOIN public.organizations o ON o.id = m.organization_id
     GROUP BY m.user_id
    HAVING count(*) = 1
       AND bool_and((m.deleted_at IS NULL AND m.scim_active) OR o.owner_id = m.user_id)
  )
  UPDATE public.lusha_dm_search_history h
     SET organization_id = v.organization_id,
         metadata = h.metadata || '{"empresa_preenchida_por": "E053"}'::jsonb
    FROM vinculo_unico v
   WHERE h.user_id = v.user_id
     AND h.organization_id IS NULL;
  GET DIAGNOSTICS _preenchidas = ROW_COUNT;

  ALTER TABLE public.lusha_dm_search_history ENABLE TRIGGER trg_lusha_dm_hist_updated;

  SELECT count(*) INTO _sem_empresa
    FROM public.lusha_dm_search_history
   WHERE organization_id IS NULL;
  RAISE NOTICE 'E053: % linha(s) preenchida(s), % ainda sem empresa', _preenchidas, _sem_empresa;
END;
$$;
