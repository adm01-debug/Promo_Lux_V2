-- A-097: a campanha mostrava total de aberturas, cliques e respostas, mas nada
-- por passo da sequência — não dava para ver em qual e-mail a sequência perde
-- o contato. `campaign_events` não guarda o passo, então a atribuição é por
-- tempo: cada abertura/clique conta para a última mensagem enviada àquele
-- destinatário até o momento do evento (é como o motor dispara: um passo de
-- cada vez por destinatário). A resposta usa `campaign_replies.message_id`
-- quando existe e cai no mesmo critério de tempo quando não existe.
--
-- `continuou` é quantos destinatários daquele passo chegaram a receber o passo
-- seguinte: é a conversão de passo para passo que faltava.
CREATE OR REPLACE FUNCTION public.campaign_step_stats(_campaign_id uuid)
 RETURNS TABLE(
   step_index integer,
   enviados bigint,
   abertos bigint,
   clicados bigint,
   respondidos bigint,
   continuou bigint,
   open_rate numeric,
   click_rate numeric,
   reply_rate numeric,
   continue_rate numeric
 )
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_org uuid;
BEGIN
  SELECT c.organization_id INTO v_org FROM public.campaigns c WHERE c.id = _campaign_id;
  IF NOT FOUND OR NOT public.is_org_member(v_org, auth.uid()) THEN
    RETURN;  -- sem membership: nenhuma linha (nao vaza existencia da campanha)
  END IF;

  RETURN QUERY
  WITH msgs AS (
    SELECT m.id, m.recipient_id, m.step_index AS passo, m.sent_at
      FROM public.campaign_messages m
     WHERE m.campaign_id = _campaign_id
       AND COALESCE(m.delivery_status, 'sent') <> 'failed'
  ),
  atribuidos AS (
    SELECT e.event_type, e.recipient_id, p.passo
      FROM public.campaign_events e
      JOIN LATERAL (
        SELECT m.passo
          FROM msgs m
         WHERE m.recipient_id = e.recipient_id
           AND m.sent_at <= e.occurred_at
         ORDER BY m.sent_at DESC
         LIMIT 1
      ) p ON true
     WHERE e.campaign_id = _campaign_id
       AND e.event_type IN ('open', 'click')
  ),
  respostas AS (
    SELECT r.recipient_id, COALESCE(dm.passo, p.passo) AS passo
      FROM public.campaign_replies r
      LEFT JOIN msgs dm ON dm.id = r.message_id
      LEFT JOIN LATERAL (
        SELECT m.passo
          FROM msgs m
         WHERE m.recipient_id = r.recipient_id
           AND m.sent_at <= r.received_at
         ORDER BY m.sent_at DESC
         LIMIT 1
      ) p ON true
     WHERE r.campaign_id = _campaign_id
  ),
  por_passo AS (
    SELECT m.passo, count(DISTINCT m.recipient_id) AS enviados
      FROM msgs m
     GROUP BY m.passo
  ),
  eventos AS (
    SELECT a.passo,
           count(DISTINCT a.recipient_id) FILTER (WHERE a.event_type = 'open')  AS abertos,
           count(DISTINCT a.recipient_id) FILTER (WHERE a.event_type = 'click') AS clicados
      FROM atribuidos a
     WHERE a.passo IS NOT NULL
     GROUP BY a.passo
  ),
  respondidos AS (
    SELECT r.passo, count(DISTINCT r.recipient_id) AS respondidos
      FROM respostas r
     WHERE r.passo IS NOT NULL
     GROUP BY r.passo
  ),
  seguintes AS (
    SELECT atual.passo,
           count(DISTINCT atual.recipient_id) AS continuou
      FROM msgs atual
      JOIN msgs proximo
        ON proximo.recipient_id = atual.recipient_id
       AND proximo.passo = atual.passo + 1
     GROUP BY atual.passo
  )
  SELECT p.passo,
         p.enviados,
         COALESCE(ev.abertos, 0),
         COALESCE(ev.clicados, 0),
         COALESCE(rs.respondidos, 0),
         COALESCE(sg.continuou, 0),
         ROUND(100.0 * COALESCE(ev.abertos, 0)     / NULLIF(p.enviados, 0), 1),
         ROUND(100.0 * COALESCE(ev.clicados, 0)    / NULLIF(p.enviados, 0), 1),
         ROUND(100.0 * COALESCE(rs.respondidos, 0) / NULLIF(p.enviados, 0), 1),
         ROUND(100.0 * COALESCE(sg.continuou, 0)   / NULLIF(p.enviados, 0), 1)
    FROM por_passo p
    LEFT JOIN eventos ev     ON ev.passo = p.passo
    LEFT JOIN respondidos rs ON rs.passo = p.passo
    LEFT JOIN seguintes sg   ON sg.passo = p.passo
   ORDER BY p.passo;
END;
$function$;

COMMENT ON FUNCTION public.campaign_step_stats(uuid) IS
  'A-097: envios, aberturas, cliques, respostas e continuidade por passo da sequencia da campanha. Abertura/clique sao atribuidos a ultima mensagem enviada ao destinatario ate o evento.';

REVOKE ALL ON FUNCTION public.campaign_step_stats(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.campaign_step_stats(uuid) TO authenticated, service_role;
