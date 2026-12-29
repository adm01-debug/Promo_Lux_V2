# Funções e visões do banco sem uso (lista conferida)

Conferência de **2026-12-27** (E142 · A-019, A-046). **Nada foi apagado.** Remover exige migration e a resposta do
dono (decisão D36 do plano; recomendação: apagar, mantendo as de manutenção e de limpeza).

## Como foi conferido

Cada nome foi procurado, por palavra inteira, em:

- código: `src/` (sem `types.ts`), `supabase/functions/`, `scripts/`, `e2e/`, `.github/`;
- banco (retrato da branch `contexto`, mesmo dia): rotinas agendadas, políticas, visões, gatilhos, defaults e
  índices das tabelas, e o corpo das outras funções (sem comentários).

"Sem uso" = nenhuma chamada em execução: só aparece na própria definição, em tipos, em testes, em scripts de
conferência ou em outra função também sem uso. A única chamada por nome montado em variável encontrada no código
usa nomes escritos por extenso no mesmo arquivo, que a busca enxerga.

**Limite:** quem chama o banco de fora do repositório (operador no painel SQL, automação externa, outro sistema
com chave) não aparece aqui. Antes de apagar, confira o registro de chamadas do projeto.

## Funções: 26 sem chamada em execução

O plano citava 18; a diferença é o que mudou desde o retrato de 12/12 e o fecho das chamadas em cadeia.

### Manter (limpeza, manutenção ou apoio às migrations)

| Função                           | O que faz                                  | Observação                                                          |
| -------------------------------- | ------------------------------------------ | ------------------------------------------------------------------- |
| `prune_client_error_reports`     | apaga relatos antigos de erro do navegador | falta agendar, não apagar                                           |
| `cleanup_old_idempotency_keys`   | apaga chaves de reenvio com mais de 24 h   | falta agendar, não apagar                                           |
| `dlq_purge_stale_network_errors` | apaga itens antigos da fila de erros       | limpeza manual                                                      |
| `anexar_auditoria`               | liga a trilha de auditoria a uma tabela    | usada por migrations (e citada em teste)                            |
| `handle_updated_at`              | gatilho que carimba `updated_at`           | nenhum gatilho a usa hoje; o modelo de migration ainda manda usá-la |

### Candidatas a apagar

| Função                            | O que faz                                          | O que ajustar junto                                                        |
| --------------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------- |
| `api_latency_percentiles`         | percentis de tempo de resposta por endereço        |                                                                            |
| `audit_stream_set_active`         | liga ou desliga um destino de auditoria externa    |                                                                            |
| `can_access`                      | consulta a matriz de permissões por papel          | conferir o plano da matriz de permissões antes                             |
| `claim_instagram_tasks`           | reserva tarefas da fila do Instagram               | `supabase/functions/_shared/__tests__/guard-centralizado-aplicado.test.ts` |
| `dlq_top_reasons`                 | motivos mais comuns na fila de erros               |                                                                            |
| `enqueue_scrape_task`             | enfileira tarefa de raspagem                       |                                                                            |
| `evaluate_dlq_alerts`             | avalia alertas da fila de erros                    | `scripts/sql/check-auth-gates.sql` e o mesmo teste de guarda               |
| `fn_lusha_contact_cache_lookup`   | procura contato já enriquecido                     | só é chamada por `fn_lux_cache_gate`: apagar juntas                        |
| `fn_lusha_contact_mark_cache_hit` | marca reaproveitamento de contato                  |                                                                            |
| `fn_lux_cache_gate`               | decide se um contato precisa ser enriquecido       |                                                                            |
| `fn_lux_cache_stats`              | números do reaproveitamento de contatos            |                                                                            |
| `fn_lux_enrichment_gate`          | decide se enriquece um perfil                      |                                                                            |
| `fn_lux_save_enriched_contact`    | grava contato enriquecido                          |                                                                            |
| `fn_mark_contact_rechecked`       | marca contato reconferido                          |                                                                            |
| `get_hubspot_api_key`             | devolve a chave do HubSpot da organização          | `scripts/sql/check-chave-hubspot.sql`                                      |
| `heartbeat_workflow_run`          | renova a reserva de uma execução de workflow       |                                                                            |
| `is_service_role`                 | diz se a chamada vem do servidor                   |                                                                            |
| `recalcular_ciclo_de_vida_todas`  | recalcula em lote o estágio das empresas           | é ferramenta de correção manual: confirmar antes                           |
| `recontar_reunioes_campanha`      | reconta reuniões das campanhas                     | idem                                                                       |
| `seed_default_lost_reasons`       | cria os motivos de perda padrão de uma organização | foi feita para a tela chamar, e a tela não chama                           |
| `workflow_run_aguardando`         | até quando uma execução de workflow está em espera |                                                                            |

Ao apagar: `DROP FUNCTION` sem `CASCADE`, na mesma PR regenerar `src/integrations/supabase/types.ts` e ajustar
os arquivos da última coluna.

## Visões

| Visão                       | Quem a cita fora de `types.ts`                                                         | Proposta                           |
| --------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------- |
| `oracle_v2_health`          | ninguém                                                                                | apagar                             |
| `v_lusha_cache_stats`       | ninguém                                                                                | apagar                             |
| `v_lux_enrichment_health`   | ninguém                                                                                | apagar                             |
| `v_extensions_audit`        | `scripts/schema-drift-baseline.txt`, `scripts/sql/view-security-definer-allowlist.txt` | apagar, ajustando os dois arquivos |
| `v_sec_definer_anon_grants` | `scripts/check-anon-grants-view.sh`, `.github/workflows/ci.yml` e listas em `scripts/` | **manter** (guarda do CI)          |

As visões são consultas de diagnóstico: apagar não muda nada na tela, mas quem as consulta no painel SQL perde o
atalho.
