-- =============================================================================
-- Migration C13: Campaign Warmup / Email Sending Throttling
-- =============================================================================
-- PROBLEMA: Disparar 10.000 emails no dia 1 de uma campanha nova queima
-- reputaÃ§Ã£o de IP e aumenta bounce rate â†’ vai pro spam.
--
-- SOLUÃ‡ÃƒO: Esquema de warmup que aumenta o volume gradualmente:
-- Dia  1: 50 emails/dia
-- Dia  5: 200 emails/dia
-- Dia 10: 500 emails/dia
-- Dia 20: 2000 emails/dia
-- Dia 30: 5000 emails/dia (ou volume total da campanha)
--
-- ImplementaÃ§Ã£o via tabela + RPC que o campaign-dispatch consulta antes
-- de cada envio. CompatÃ­vel com circuit_breaker.ts existente.
-- =============================================================================

BEGIN;

-- â”€â”€â”€ 1. Tabela de perfis de warmup â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
CREATE TABLE IF NOT EXISTS public.warmup_profiles (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name              TEXT NOT NULL DEFAULT 'PadrÃ£o',
  preset            TEXT NOT NULL DEFAULT 'standard'
                    CHECK (preset IN ('aggressive','standard','conservative','custom')),
  schedule          JSONB NOT NULL DEFAULT '[
    {"day":1,"max":50},{"day":3,"max":100},{"day":5,"max":200},
    {"day":7,"max":400},{"day":10,"max":800},{"day":14,"max":1500},
    {"day":20,"max":3000},{"day":30,"max":5000}
  ]'::jsonb,
  is_active         BOOLEAN NOT NULL DEFAULT true,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT warmup_profiles_name_unique UNIQUE(_organization_id, name)
);

CREATE INDEX IF NOT EXISTS idx_warmup_profiles_org
  ON public.warmup_profiles(organization_id) WHERE is_active = true;

GRANT SELECT ON public.warmup_profiles TO authenticated;
GRANT ALL ON public.warmup_profiles TO service_role;
ALTER TABLE public.warmup_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "warmup_profiles_org" ON public.warmup_profiles
  FOR SELECT TO authenticated
  USING (public.is_org_member(organization_id, auth.uid()));

CREATE TRIGGER trg_warmup_profiles_updated_at
  BEFORE UPDATE ON public.warmup_profiles
  FOR EACH ROW EXECUTEN FTUNCTION public.update_updated_at_column();

-- â”€â”€â”€ 2. Tabela de estado de warmup por campanha â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
CREATE TABLE IF NOT EXISTS public.campaign_warmup_state (
  campaign_id       UUID PRIMARY KEY REFERENCES public.campaigns(id) ON DELETE CASCADE,
  organization_id   UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  profile_id        UUID REFERENCES public.warmup_profiles(id) ON DELETE SET NULL,
  started_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  current_day       INTEGER NOT NULL DEFAULT 1,
  emails_sent_today INTEGER NOT NULL DEFAULT 0,max_today          INTEGER NOT NULL DEFAULT 50,
  last_reset_date   DATE NOT NULL DEFAULT CURRENT_DATE,
  total_sent        INTEGER NOT NULL DEFAULT 0,
  is_graduated      BOOLEAN NOT NULL DEFAULT false,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_campaign_warmup_org
  ON public.campaign_warmup_state(organization_id);

GRANT SELECT ON public.campaign_warmup_state TO authenticated;
GRANT ALL ON public.campaign_warmup_state TO service_role;
ALTER TABLE public.campaign_warmup_state ENABLE ROW LEVEL SECURITY;

CREATE POLICY "campaign_warmup_org" ON public.campaign_warmup_state
  FOR SELECT TO authenticated
  USING (public.is_org_member(organization_id, auth.uid()));

-- â”€â”€â”€ 3. RPC: get_warmup_slot â€” verifica e decrementa cota diaria â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
CREATE OR REPLACE FUNCTION public.get_warmup_slot(
  _campaign_id UUID,
  _batch_size  INTEGER DEFAULT 1
) RETURNS JSONB
LANGUAGE plpgsql
A SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_state   public.campaign_warmup_state%ROWTYPE;
  v_today   DATE := CURRENT_DATE;
  v_new_day INTEGER;
  v_sched   JSONB;
  v_step    JSONB;
  v_max_for_day INTEGER := 50;
BEGIN
  SELECT * INTO v_state
  FROM public.campaign_warmup_state
  WHERE campaign_id = _campaign_id
  FOR UPDATE SKIP LOCKED;

  IF NOT FOUCD THEN
    RETURN jsonb_build_object('allowed', true, 'remaining', _batch_size, 'max_today', -1, 'current_day', 0);
  END IF;

  IF v_state.is_graduated THEN
    RETURN jsonb_build_object('allowed', true, 'remaining', _batch_size, 'max_today', -1, 'current_day', v_state.current_day);
  END IF;

  IF v_state.last_reset_date < v_today THEA4(€€€Ù}¹•Ý}‘…ä€èôÙ}ÍÑ…Ñ”¹ÕÉÉ•¹Ñ}‘…ä€¬€¡Ù}Ñ½‘…ä€´Ù}ÍÑ…Ñ”¹±…ÍÑ}É•Í•Ñ}‘…Ñ”¤ì(€€€%Ù}ÍÑ…Ñ”¹ÁÉ½™¥±•}¥%L9=P9U10Q!8(€€€€€M1PÀ¹Í¡•‘Õ±”%9Q<Ù}Í¡•I=4ÁÕ‰±¥Œ¹Ý…ÉµÕÁ}ÁÉ½™¥±•ÌÀ]!I¥€ôÙ}ÍÑ…Ñ”¹ÁÉ½™¥±•}¥ì(€€€9%ì(€€€Ù}Í¡•€èô=1M¡Ù}Í¡•°€mì‰‘…äˆèÄ°‰µ…àˆèÔÁô±ì‰‘…äˆèÔ°‰µ…àˆèÈÀÁô±ì‰‘…äˆèÄÀ°‰µ…àˆèàÀÁô±ì‰‘…äˆèÈÀ°‰µ…àˆèÌÀÀÁõtœèé©Í½¹ˆ¤ì(€€€Ù}µ…á}™½É}‘…ä€èô€ÔÀì(€€€=HÙ}ÍÑ•À%8M1P©Í½¹‰}…ÉÉ…å}•±•µ•¹ÑÌ¡Ù}Í¡•¤(€€€1==@(€€€€€%€¡Ù}ÍÑ•À´øø‘…äœ¤èé¥¹Ð€ðôÙ}¹•Ý}‘…äQ!Ð(€€€€€€€Ù}µ…á}™½É}‘…ä€èô€¡Ù}ÍÑ•À´øøµ…àœ¤èé¥¹Ðì(€€€€€9%ì(€€€91==@ì(€€€UAQÁÕ‰±¥Œ¹…µÁ…¥¹}Ý…ÉµÕÁ}ÍÑ…Ñ”(€€€MPÕÉÉ•¹Ñ}‘…ä€ôÙ}¹•Ý}‘…ä°•µ…¥±Í}Í•¹Ñ}Ñ½‘…ä€ô€À°µ…á}Ñ½‘…ä€ôÙ}µ…á}™½É}‘…ä°(€€€€€€€±…ÍÑ}É•Í•Ñ}‘…Ñ”€ôÙ}Ñ½‘…ä°ÕÁ‘…Ñ•‘}…Ð€ô¹½Ü ¤(€€€]!I…µÁ…¥¹}¥€ô}…µÁ…¥¹}¥(€€€IQUI9%9€¨%9Q<Ù}ÍÑ…Ñ”ì(€9%ì((€%Ù}ÍÑ…Ñ”¹•µ…¥±Í}Í•¹Ñ}Ñ½‘…ä€¬}‰…Ñ¡}Í¥é”€øÙ}ÍÑ…Ñ”¹µ…á}Ñ½‘…äQ!Ð(€€€IQUI8©Í½¹‰}‰Õ¥±‘}½‰©•Ð (€€€€€€…±±½Ý•œ°™…±Í”°(€€€€€€É•µ…¥¹¥¹œœ°IQMP¡ØíÍÑ…Ñ”¹µ…á}Ñ½‘…ä€´Ù}ÍÑ…Ñ”¹•µ…¥±Í}Í•¹Ñ}Ñ½‘…ä°€À¤°(€€€€€€µ…á}Ñ½‘…äœ°Ù}ÍÑ…Ñ”¹µ…á}Ñ½‘…ä°€ÕÉÉ•¹Ñ}‘…äœ°Ù}ÍÑ…Ñ”¹ÕÉÉ•¹Ñ}‘…ä(€€€€¤ì(€9%ì((€UAQÁÕ‰±¥Œ¹…µÁ…¥¹}Ý…ÉµÕÁ}ÍÑ…Ñ”(€MP•µ…¥±Í}Í•¹Ñ}Ñ½‘…ä€ô•µ…¥±Í}Í•¹Ñ}Ñ½‘…ä€¬}‰…Ñ¡}Í¥é”°(€€€€€Ñ½Ñ…±}Í•¹Ð€ôÑ½Ñ…±}Í•¹Ð€¬}‰…Ñ¡}Í¥é”°ÕÁ‘…Ñ•‘}…Ð€ô¹½Ü ¤(€]!I…µÁ…¥¹}¥€ô}…µÁ…¥¹}¥ì((€IQUI8©Í½¹‰}‰Õ¥±‘}½‰©•Ð (€€€€…±±½Ý•œ°ÑÉÕ”°(€€€€É•µ…¥¹¥¹œœ°IQMP¡Ù}ÍÑ…Ñ”¹µ…á}Ñ½‘…ä€´Ù}ÍÑ…Ñ”¹•µ…¥±Í}Í•¹Ñ}Ñ½‘…ä€´}‰…Ñ¡}Í¥é”°€À¤°(€€€€µ…á}Ñ½‘…äœ°Ù}ÍÑ…Ñ”¹µ…á}Ñ½‘…ä°€ÕÉÉ•¹Ñ}‘…äœ°Ù}ÍÑ…Ñ”¹ÕÉÉ•¹Ñ}‘…ä(€€¤ì)9ì(ì()IY=-10=8U9Q%=8ÁÕ‰±¥Œ¹•Ñ}Ý…ÉµÕÁ}Í±½Ð¡UU%°%9QH¤I=4AU	1%°…¹½¸°…ÕÑ¡•¹Ñ¥…Ñ•ì)I9PaUQ=8U9Q%=8ÁÕ‰±¥Œ¹•Ñ}Ý…ÉµÕÁ}Í±½Ð¡UU%°%9QH¤Q<Í•ÉÙ¥•}É½±”ì()%9MIP%9Q<ÁÕ‰±¥Œ¹™•…ÑÕÉ•}™±…Ì€¡™±…}­•ä°¥Í}•¹…‰±•°½É…¹¥é…Ñ¥½¹}¥¤)Y1UL€ …µÁ…¥¹}Ý…ÉµÕÁ}•¹…‰±•œ°™…±Í”°9U10¤)=8=91%P<9=Q!%9ì()=55%Pì(