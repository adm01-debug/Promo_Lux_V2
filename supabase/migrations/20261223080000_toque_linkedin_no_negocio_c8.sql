-- C8 / matriz 16: o proximo melhor canal ja recomendava LinkedIn e o link do
-- perfil abria numa nova aba, mas o toque nao ficava registrado: o negocio
-- continuava "sem contato" e o mesmo contato voltava como prioridade alta na
-- fila. Aqui a atividade ganha o tipo `linkedin`, para o toque ter historico
-- proprio e contar como contato (o que zera o relogio do prox. melhor canal).

DO $$
DECLARE
  v_nome text;
BEGIN
  SELECT c.conname INTO v_nome
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
   WHERE n.nspname = 'public'
     AND t.relname = 'deal_activities'
     AND c.contype = 'c'
     AND pg_get_constraintdef(c.oid) ILIKE '%stage_change%';

  IF v_nome IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.deal_activities DROP CONSTRAINT %I', v_nome);
  END IF;
END $$;

ALTER TABLE public.deal_activities
  ADD CONSTRAINT deal_activities_type_check
  CHECK (type = ANY (ARRAY['note','call','email','meeting','stage_change','system','linkedin']));