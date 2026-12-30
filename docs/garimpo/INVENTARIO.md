# INVENTÁRIO DO GARIMPO — Promo_Lux_V2

Fonte do método: `~/projetos/_docs/ECOSSISTEMA-COORDENACAO/PLANO-MESTRE/GARIMPO.md`.
Varredura de 2026-12-30 · ramo `copilot/garimpo-onda1-31122200` · base `origin/main` `e7aef6ac0`.
Leitura pura: nenhum pacote instalado, nenhuma worktree nova, nenhum comando destrutivo.

Prova usada em F1 e F2: comparação **arquivo a arquivo** de conteúdo
(`git cat-file -e origin/main:<arquivo>` + `git diff <ramo>:<arquivo> origin/main:<arquivo>`),
não por árvore — 141 ramos foram testados por árvore e nenhum deu prova válida.

## Números de antes

| Fonte | O que foi varrido | Total bruto |
|---|---|---|
| F1 | entregas **fechadas sem juntar** (48 com ramo no remoto + 218 recuperadas pelo commit da própria PR) | **266** |
| F2 | ramos de trabalho em `origin` | 119 |
| F2 | refs históricas `origin-arquivo/*`, `pr/*`, `autosave/*` | 1822 |
| F3 | arquivos apagados na história da main e ausentes hoje, no escopo do validador | 44 |
| F3 | arquivos apagados fora desse escopo (raiz, `docs/`, `scripts/`, `e2e/`, `playwright/`) | 29 |

## F1 — entregas fechadas sem juntar (266)

| Item | Fonte | Origem | O que faz | Veredito | Evidência | Destino |
|---|---|---|---|---|---|---|
| G001 | F1 | #859 `0c331bf6f` | ci: entrega com banco só entra com o rótulo do commit liberado | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 1 · AGENTS.md | reimplementar a partir do commit `0c331bf6f` |
| G002 | F1 | #858 `850d87c9a` | chore: ensaio da trava, commit novo [skip ci] | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · supabase/migrations/ensaio-da-trava.txt | reimplementar a partir do commit `850d87c9a` |
| G003 | F1 | #855 `79549f5df` | docs(seguranca): marcar a revisão interna e registrar o teste externo  | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · SECURITY.md | reimplementar a partir do commit `79549f5df` |
| G004 | F1 | #854 `be0597b6e` | chore(docs): descreve 3 tabelas e 2 visões e corrige letras quebradas  | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 2 · scripts/check-encoding.sh, supabase/migrations/20261227124000_descreve_3_tabelas_e_2_visoes_e148.sql | reimplementar a partir do commit `be0597b6e` |
| G005 | F1 | #851 `86bac2572` | test(e2e): dispensa o cartão de primeiros passos que cobria o botão Bu | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 1 · e2e/helpers/lushaMocks.ts, e2e/lusha-flows.spec.ts | reimplementar a partir do commit `86bac2572` |
| G006 | F1 | #850 `84e36fec2` | Merge branch 'main' into claude/chore-testes-ranking-metas-funil-26122 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 9 · exist-mas-dif: 0 · scripts/automation.config.json, scripts/check-funil.sh | reimplementar a partir do commit `84e36fec2` |
| G007 | F1 | #849 `a6bef9b4a` | fix(banco): usa versoes livres nas migrations da E131 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 4 · exist-mas-dif: 0 · scripts/check-migrations.sh, scripts/sql/check-auth-gates.sql | reimplementar a partir do commit `a6bef9b4a` |
| G008 | F1 | #847 `48f4716db` | Merge branch 'main' into claude/chore-prova-lgpd-no-banco-261226-0235 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · scripts/check-auth-gates.sh, scripts/sql/check-dsar-erasure.sql | reimplementar a partir do commit `48f4716db` |
| G009 | F1 | #846 `b25d455ac` | feat(api-publica): separa o tráfego de teste do uso real (E149) | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 8 · exist-mas-dif: 1 · scripts/sql/check-auth-gates.sql, src/components/lux/monitoring/ApiLatencyPanel.tsx | reimplementar a partir do commit `b25d455ac` |
| G010 | F1 | #845 `8ff216562` | chore(banco): retira 4 índices repetidos e indexa as chaves estrangeir | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · scripts/sql/check-auth-gates.sql, supabase/migrations/20261226024400_indices_repetidos_e_chaves_estrangeiras_a040.sql | reimplementar a partir do commit `8ff216562` |
| G011 | F1 | #844 `5074c1a21` | fix(tipos): declara contar_registros_do_membro em types.ts (E031) | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 7 · exist-mas-dif: 1 · scripts/sql/check-auth-gates.sql, src/components/lux/OrganizationsView.tsx | reimplementar a partir do commit `5074c1a21` |
| G012 | F1 | #843 `e7746e40f` | fix(banco): valida a moeda dos negocios antigos (E143 / A-038) | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · supabase/migrations/20261226023000_valida_moeda_dos_negocios_a038.sql | reimplementar a partir do commit `e7746e40f` |
| G013 | F1 | #842 `d8193e965` | fix(banco): junta a E074 com a versão de contrato e dá timestamp único | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 1 · scripts/sql/check-auth-gates.sql, supabase/migrations/20261226031500_webhook_dispara_para_qualquer_membro_e074.sql | reimplementar a partir do commit `d8193e965` |
| G014 | F1 | #841 `07d042abc` | fix(oraculo): preenche a empresa no historico antigo de busca de decis | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 1 · src/components/lux/__tests__/LushaIntelligenceView.historico.test.tsx, supabase/migrations/20261226022500_historico_decisores_empres | reimplementar a partir do commit `07d042abc` |
| G015 | F1 | #840 `926711fec` | fix(banco): para o alarme falso de rotina parada (E037 / A-033) | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · scripts/sql/check-auth-gates.sql, supabase/migrations/20261226030000_cron_parado_sem_alarme_falso_e037.sql | reimplementar a partir do commit `926711fec` |
| G016 | F1 | #798 `489891776` | chore: atualiza o grafo do Graphify | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · graphify-out/GRAPH_REPORT.md, graphify-out/manifest.json | reimplementar a partir do commit `489891776` |
| G017 | F1 | #790 `47fd3e384` | fix(ci): registra o guarda de ação fixada no dispatcher e cobre com te | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 3 · exist-mas-dif: 2 · scripts/automation.config.json, scripts/check-actions-pinned.sh | reimplementar a partir do commit `47fd3e384` |
| G018 | F1 | #789 `b01f96f5e` | fix(ci): registra o guarda de visoes na automacao local (E124) | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 4 · exist-mas-dif: 3 · scripts/automation.config.json, scripts/check-view-security-definer.sh | reimplementar a partir do commit `b01f96f5e` |
| G019 | F1 | #788 `73d693ba9` | Merge branch 'main' into claude/infra-teste-isolamento-diario-261226-0 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 3 · exist-mas-dif: 0 · supabase/functions/rls-tests/_fixtures.ts, supabase/functions/rls-tests/index.test.ts | reimplementar a partir do commit `73d693ba9` |
| G020 | F1 | #787 `e93ab2c4d` | fix(seguranca): 5 rotinas de plataforma só para admin da plataforma (E | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 9 · exist-mas-dif: 0 · scripts/sql/check-auth-gates.sql, src/components/lux/monitoring/PartitionAdvisoryPanel.tsx | reimplementar a partir do commit `e93ab2c4d` |
| G021 | F1 | #786 `b253442c9` | fix(banco): variavel de papel vazia nao recusa o envio agendado (E007) | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 6 · exist-mas-dif: 0 · scripts/sql/check-auth-gates.sql, supabase/functions/_shared/__tests__/portao-admin-de-plataforma.test.ts | reimplementar a partir do commit `b253442c9` |
| G022 | F1 | #780 `19534a98e` | fix(banco): exceção de visão que roda como dono vira lista fechada (E0 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 4 · exist-mas-dif: 1 · scripts/supabase_snapshot/snapshot.py, scripts/supabase_snapshot/test_snapshot.py | reimplementar a partir do commit `19534a98e` |
| G023 | F1 | #779 `b9fc1df4a` | fix(banco): papel de vinculo removido ou desligado deixa de valer (E00 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · scripts/sql/check-auth-gates.sql, supabase/migrations/20261226013100_has_org_role_concilia_vinculo_morto_e_gerente_a015.sql | reimplementar a partir do commit `b9fc1df4a` |
| G024 | F1 | #738 `755c02287` | style(manutencao): aplica correcoes locais verificadas | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 15 · exist-mas-dif: 0 · src/App.tsx, src/components/automation/WorkflowEditor.tsx | reimplementar a partir do commit `755c02287` |
| G025 | F1 | #719 `06ab6ea11` | fix(ci): guardas do banco rodam contra o schema real e anon para de le | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 14 · exist-mas-dif: 7 · inventario/estado/edges.json, scripts/sql/anon-table-select-baseline.txt | reimplementar a partir do commit `06ab6ea11` |
| G026 | F1 | #715 `1b285a2f4` | Merge remote-tracking branch 'origin/main' into claude/feat-bitrix-2-d | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 12 · exist-mas-dif: 5 · inventario/estado/edges.json, src/components/lux/lusha/OracleV2Panel.tsx | reimplementar a partir do commit `1b285a2f4` |
| G027 | F1 | #714 `84c091ee6` | Merge remote-tracking branch 'origin/main' into claude/feat-bitrix-sub | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 8 · exist-mas-dif: 1 · src/components/lux/lusha/OracleV2Panel.tsx, src/hooks/useOracleV2.ts | reimplementar a partir do commit `84c091ee6` |
| G028 | F1 | #710 `e8b60419f` | docs(gaps): R1.5 e Q1 fechados com 13 das 15 tabelas de soft delete ex | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 5 · exist-mas-dif: 1 · src/components/lux/RecycleBinView.tsx, src/integrations/supabase/__tests__/trashLabelColumns.test.ts | reimplementar a partir do commit `e8b60419f` |
| G029 | F1 | #709 `3b4280d12` | docs(ecossistema): cruzamento do manual com o codigo e correcao do que | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 290 · exist-mas-dif: 18 · AGENTS.md, index.html | reimplementar a partir do commit `3b4280d12` |
| G030 | F1 | #707 `7e7789ff8` | Merge branch 'main' into claude/feat-crm-substitui-bitrix-261221-1445 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 8 · exist-mas-dif: 1 · src/components/lux/lusha/OracleV2Panel.tsx, src/hooks/useOracleV2.ts | reimplementar a partir do commit `7e7789ff8` |
| G031 | F1 | #705 `bbe5bcc72` | Merge branch 'main' into claude/feat-lixeira-r15-q1-261221-1405 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 5 · exist-mas-dif: 1 · src/components/lux/RecycleBinView.tsx, src/integrations/supabase/__tests__/trashLabelColumns.test.ts | reimplementar a partir do commit `bbe5bcc72` |
| G032 | F1 | #704 `e45dee33f` | Merge branch 'main' into claude/feat-consentimento-h16-261221-1359 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 10 · exist-mas-dif: 1 · src/components/lux/CompanyDetailModal.tsx, src/components/lux/company-detail/tabs/ConsentTab.tsx | reimplementar a partir do commit `e45dee33f` |
| G033 | F1 | #703 `acb66625d` | Merge branch 'main' into claude/feat-auditoria-negocio-r16-261221-1355 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 3 · exist-mas-dif: 2 · scripts/sql/check-audit-triggers.sql, src/integrations/supabase/__tests__/auditoriaCobertura.test.ts | reimplementar a partir do commit `acb66625d` |
| G034 | F1 | #683 `e30d7b99f` | fix(cors): fecha o curinga restante e o buraco da guarda (F37) | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 1 · supabase/functions/_shared/__tests__/cors-origem-guarda.test.ts, supabase/functions/instagram-worker-health/index.ts | reimplementar a partir do commit `e30d7b99f` |
| G035 | F1 | #682 `ce346101e` | fix(mapa): geocodificacao passa a rodar no servidor (F44) | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 6 · exist-mas-dif: 1 · src/components/lux/AddCompanyDialog.tsx, src/components/lux/CompaniesMapView.tsx | reimplementar a partir do commit `ce346101e` |
| G036 | F1 | #679 `72168dd10` | feat(gmaps): cancelar job sem apagar o historico | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 3 · exist-mas-dif: 1 · src/components/lux/GmapsScraperView.tsx, src/lib/api/gmaps.ts | reimplementar a partir do commit `72168dd10` |
| G037 | F1 | #676 `dd6309af3` | feat(notificacoes): produtores gravam deep_link e clique navega no SPA | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 9 · exist-mas-dif: 1 · src/components/lux/NotificationsPanel.tsx, src/hooks/__tests__/useRealtimeCompanies.test.ts | reimplementar a partir do commit `dd6309af3` |
| G038 | F1 | #673 `512548aae` | fix(perfil): upload do avatar via edge function profile-avatar (F25) | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 5 · exist-mas-dif: 2 · src/components/lux/SettingsView.tsx, src/components/lux/settings/AvatarUploader.tsx | reimplementar a partir do commit `512548aae` |
| G039 | F1 | #669 `5f7eed395` | feat(auditoria): trilha de auditoria nas 43 tabelas de negocio sem cob | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 3 · exist-mas-dif: 1 · scripts/sql/check-audit-triggers.sql, src/integrations/supabase/__tests__/auditoriaCobertura.test.ts | reimplementar a partir do commit `5f7eed395` |
| G040 | F1 | #667 `22b0f9d32` | docs(gaps): H16 e P1 fechados - consentimento por titular medido em pr | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 10 · exist-mas-dif: 1 · src/components/lux/CompanyDetailModal.tsx, src/components/lux/company-detail/tabs/ConsentTab.tsx | reimplementar a partir do commit `22b0f9d32` |
| G041 | F1 | #665 `3aeb1235c` | docs(gaps): R1.5 e Q1 fechados com 13 das 15 tabelas de soft delete ex | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 5 · exist-mas-dif: 1 · src/components/lux/RecycleBinView.tsx, src/integrations/supabase/__tests__/trashLabelColumns.test.ts | reimplementar a partir do commit `3aeb1235c` |
| G042 | F1 | #656 `8887f4ca6` | chore(deps)(deps-dev): Bump the desenvolvimento group with 7 updates | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G043 | F1 | #655 `b93163a47` | chore(deps)(deps): Bump the producao-minor-patch group with 5 updates | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G044 | F1 | #643 `058743eb5` | feat(push): notificações Web Push no PWA e revalidação dos gaps | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 12 · exist-mas-dif: 1 · public/sw.js, src/components/lux/SettingsView.tsx | reimplementar a partir do commit `058743eb5` |
| G045 | F1 | #624 `83c3852ea` | fix(db): lixeira purga stakeholders, email_templates e scheduled_repor | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · supabase/migrations/20261214130000_purge_ampliado_r1_5.sql | reimplementar a partir do commit `83c3852ea` |
| G046 | F1 | #623 `7a433963a` | feat(org): convite de organizacao enviado por e-mail pela conta conect | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 3 · exist-mas-dif: 0 · src/components/lux/OrganizationsView.tsx, src/components/lux/organizations/InviteSection.tsx | reimplementar a partir do commit `7a433963a` |
| G047 | F1 | #622 `62f7ce295` | feat(workflows): espera real entre passos com pausa e retomada agendad | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 9 · exist-mas-dif: 0 · src/components/automation/WorkflowEditor.tsx, src/components/lux/WorkflowsView.tsx | reimplementar a partir do commit `62f7ce295` |
| G048 | F1 | #621 `2ce0e897f` | fix(i2): classifica lead_score_models no withOrg registry | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 9 · exist-mas-dif: 0 · src/components/lux/SettingsView.tsx, src/components/lux/__tests__/LeadScoreModelPanel.test.tsx | reimplementar a partir do commit `2ce0e897f` |
| G049 | F1 | #619 `547005ab2` | feat(crm): porta paginacao de empresas, negocios e contatos da #606 pa | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 6 · exist-mas-dif: 0 · supabase/functions/hubspot-sync/__tests__/contatos-e-pull.test.ts, supabase/functions/hubspot-sync/__tests__/sync-automatico.test.ts | reimplementar a partir do commit `547005ab2` |
| G050 | F1 | #618 `36f8b2b53` | feat(mfa): exigencia de segundo fator por organizacao (H3) | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 10 · exist-mas-dif: 0 · src/App.tsx, src/components/lux/SettingsView.tsx | reimplementar a partir do commit `36f8b2b53` |
| G051 | F1 | #617 `c2011e9a7` | feat(scim): endpoint de Groups mapeia grupo do IdP para papel do LUX | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 5 · exist-mas-dif: 0 · src/components/lux/settings/ScimPanel.tsx, src/components/lux/settings/__tests__/ScimPanel.test.tsx | reimplementar a partir do commit `c2011e9a7` |
| G052 | F1 | #616 `c4710461a` | feat(campanhas): verificacao de entregabilidade tambem na tabela de em | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 4 · exist-mas-dif: 0 · src/components/lux/__tests__/CompanyTableRow.test.tsx, src/components/lux/campaigns/CampaignRecipientsDrawer.tsx | reimplementar a partir do commit `c4710461a` |
| G053 | F1 | #615 `47fac66d5` | fix(rbac): teste da hierarquia de papeis roda no vitest | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 16 · exist-mas-dif: 2 · src/components/lux/OrganizationsView.tsx, src/components/lux/organizations/InviteSection.tsx | reimplementar a partir do commit `47fac66d5` |
| G054 | F1 | #614 `b4900ad67` | fix(d7): regenera fixture multi-tenant e classifica as tabelas de cust | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 12 · exist-mas-dif: 1 · src/components/lux/DashboardView.tsx, src/components/lux/EnrichmentCostPanel.tsx | reimplementar a partir do commit `b4900ad67` |
| G055 | F1 | #609 `252aba519` | fix(edge): sync do Singu nao pede colunas inexistentes de companies | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · supabase/functions/sync-espelho/index.ts | reimplementar a partir do commit `252aba519` |
| G056 | F1 | #608 `7fab5b56a` | fix(db): REVOKE de PUBLIC fecha audit_logs sem afetar as RPCs publicas | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 1 · supabase/migrations/20261213140000_audit_logs_append_only.sql | reimplementar a partir do commit `7fab5b56a` |
| G057 | F1 | #607 `24a9881c0` | fix(db): vincula organization_members a auth.users e remove usuario fa | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · supabase/migrations/20261213130000_membros_e_profiles_sem_usuario_fantasma.sql | reimplementar a partir do commit `24a9881c0` |
| G058 | F1 | #606 `c3851474b` | feat(integracoes): agenda o sync do HubSpot e pagina empresas/negocios | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 3 · exist-mas-dif: 1 · supabase/functions/hubspot-sync/__tests__/sync-automatico.test.ts, supabase/functions/hubspot-sync/index.ts | reimplementar a partir do commit `c3851474b` |
| G059 | F1 | #603 `4c510f5ae` | test(e2e): monitoramento na demonstracao mostra o aviso, abas exigem s | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 6 · exist-mas-dif: 1 · e2e/instagram-dlq-replay.spec.ts, e2e/monitoring-navigation.spec.ts | reimplementar a partir do commit `4c510f5ae` |
| G060 | F1 | #598 `0ef6615b6` | Merge branch 'main' into claude/feat-consumo-api-key-rebuild-261213-02 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 5 · exist-mas-dif: 0 · src/components/lux/integrations/ApiKeysPanel.tsx, src/hooks/useApiKeys.ts | reimplementar a partir do commit `0ef6615b6` |
| G061 | F1 | #595 `40c0eadf8` | Merge branch 'main' into claude/fix-guarda-escrita-rls-261213 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 24 · exist-mas-dif: 1 · src/components/lux/CampaignsView.tsx, src/components/lux/CompaniesView.tsx | reimplementar a partir do commit `40c0eadf8` |
| G062 | F1 | #592 `bf238b8f8` | fix(campanhas): avisa data de inicio futura | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · src/components/lux/CampaignsView.tsx, src/components/lux/campaigns/CampaignRecipientsDrawer.tsx | reimplementar a partir do commit `bf238b8f8` |
| G063 | F1 | #591 `6ea3a8a47` | fix(a11y): nome acessivel nos botoes de icone restantes (F2) | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 7 · exist-mas-dif: 0 · src/components/lux/LushaIntelligenceView.tsx, src/components/lux/company-detail/tabs/ContactsTab.tsx | reimplementar a partir do commit `6ea3a8a47` |
| G064 | F1 | #590 `1bd09a51f` | feat(empresas): registrar, editar e excluir avaliacoes da empresa | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 3 · exist-mas-dif: 2 · src/components/lux/CompanyReviewsList.tsx, src/components/lux/__tests__/CompanyReviewsList.escrita.test.tsx | reimplementar a partir do commit `1bd09a51f` |
| G065 | F1 | #585 `6bdc422df` | Merge branch 'main' into claude/fix-guarda-escrita-rls-261212-1345 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 24 · exist-mas-dif: 1 · src/components/lux/CampaignsView.tsx, src/components/lux/CompaniesView.tsx | reimplementar a partir do commit `6bdc422df` |
| G066 | F1 | #584 `2531e20e7` | chore(ts): liga noUnusedLocals/noUnusedParameters e conclui o que os o | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 46 · exist-mas-dif: 0 · src/components/lux/AddCompanyDialog.tsx, src/components/lux/AutoTopProgressBar.tsx | reimplementar a partir do commit `2531e20e7` |
| G067 | F1 | #583 `41038d83b` | feat(lusha): restaura botao de copiar link do LinkedIn | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · src/components/lux/LushaIntelligenceView.tsx | reimplementar a partir do commit `41038d83b` |
| G068 | F1 | #580 `661d0d52e` | feat(integrations): mostrar consumo da cota da API publica por chave | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 4 · exist-mas-dif: 0 · src/components/lux/integrations/ApiKeysPanel.tsx, src/hooks/useApiKeys.ts | reimplementar a partir do commit `661d0d52e` |
| G069 | F1 | #568 `f81d58c23` | feat(demo): aviso de demonstracao nas tres paginas de rota propria | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 4 · exist-mas-dif: 1 · src/lib/demoViews.ts, src/pages/AdminCompanies.tsx | reimplementar a partir do commit `f81d58c23` |
| G070 | F1 | #567 `a6282b0d0` | fix(hooks): consultas de automacao e desempenho so rodam com organizac | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · src/hooks/useAutomationsMonitor.ts, src/hooks/useWeeklyPerformance.ts | reimplementar a partir do commit `a6282b0d0` |
| G071 | F1 | #564 `9d9115ef5` | Merge branch 'main' into claude/fix-guarda-admin-e-badge-261212-0640 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · src/App.tsx, src/components/lux/layout/MobileBottomNav.tsx | reimplementar a partir do commit `9d9115ef5` |
| G072 | F1 | #562 `3113934b5` | Merge branch 'main' into claude/fix-cache-por-organizacao-261212-0530 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · src/components/lux/CampaignsView.tsx, src/hooks/useWebScrape.ts | reimplementar a partir do commit `3113934b5` |
| G073 | F1 | #543 `b6183a9c5` | Merge remote-tracking branch 'origin/main' into claude/chore-sc10-simb | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 47 · exist-mas-dif: 0 · src/components/lux/AddCompanyDialog.tsx, src/components/lux/AutoTopProgressBar.tsx | reimplementar a partir do commit `b6183a9c5` |
| G074 | F1 | #515 `6296b7c3f` | feat(empresas): timeline 360 da conta com disparos, negocios, score e  | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 1 · src/hooks/useCompanyDetails.ts | reimplementar a partir do commit `6296b7c3f` |
| G075 | F1 | #476 `ae82cefe1` | chore(deps)(deps-dev): bump the desenvolvimento group across 1 directo | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G076 | F1 | #474 `316a63e95` | chore(deps)(deps): bump the producao-minor-patch group across 1 direct | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G077 | F1 | #472 `94972e9cf` | chore(deps): tailwind-merge 3.7.3 (par do Tailwind 4) | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 4 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G078 | F1 | #468 `090d06de6` | chore: inventario do estado real [auto] | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · inventario/estado/edges.json | reimplementar a partir do commit `090d06de6` |
| G079 | F1 | #467 `76f41d044` | chore(deps)(deps): bump react-day-picker from 8.10.1 to 10.0.2 | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G080 | F1 | #466 `537c05016` | chore(deps)(deps): bump tailwind-merge from 2.6.0 to 3.7.3 | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G081 | F1 | #465 `821579d11` | chore(deps)(deps): bump recharts from 2.15.4 to 3.11.3 | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G082 | F1 | #464 `996ec0d8a` | chore(deps)(deps-dev): bump the desenvolvimento group across 1 directo | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G083 | F1 | #463 `c246a49dd` | chore(deps)(deps): bump the producao-minor-patch group with 2 updates | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G084 | F1 | #458 `46a8de8d6` | fix(db): revoke de PUBLIC na authenticate_api_key | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 5 · exist-mas-dif: 0 · supabase/migrations/20261205150000_lixeira_e_views_seguranca.sql, supabase/migrations/20261205152000_gatilhos_duplicados.sql | reimplementar a partir do commit `46a8de8d6` |
| G085 | F1 | #454 `8b878b94c` | Merge branch 'main' into claude/chore-db-lixeira-e-views-261205-1520 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 5 · exist-mas-dif: 0 · supabase/migrations/20261205150000_lixeira_e_views_seguranca.sql, supabase/migrations/20261205152000_gatilhos_duplicados.sql | reimplementar a partir do commit `8b878b94c` |
| G086 | F1 | #453 `5010985f0` | Merge branch 'main' into claude/fix-lixeira-webhook-261205-1435 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · supabase/functions/webhook-dispatcher/index.ts, supabase/migrations/20261205143000_webhook_nao_entrega_se_na_lixeira.sql | reimplementar a partir do commit `5010985f0` |
| G087 | F1 | #425 `e54a537cc` | fix(ci): guard de drift parseia o formato com crase do CLI v3 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · scripts/check-migration-drift.sh | reimplementar a partir do commit `e54a537cc` |
| G088 | F1 | #413 `58231a58a` | Merge branch 'main' into copilot/feat-etapas-fechamento-261203-1345 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 3 · exist-mas-dif: 3 · inventario/estado/crons.json, supabase/migrations/20261203150000_archive_cron_http_correlacao_eficiente.sql | reimplementar a partir do commit `58231a58a` |
| G089 | F1 | #411 `86e783ad0` | chore(deps)(deps): bump the producao-minor-patch group across 1 direct | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G090 | F1 | #393 `d743e7426` | docs(qa): levantamentos 055 e 057 e decisao da etapa 092 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 17 · exist-mas-dif: 2 · scripts/sql/levantamento-055-jobs-importados.sql, scripts/sql/levantamento-057-entregas-webhook.sql | reimplementar a partir do commit `d743e7426` |
| G091 | F1 | #392 `96ca88dac` | fix(edge): varredura de erro devolvido como sucesso e correção no lush | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 30 · exist-mas-dif: 1 · src/components/lux/lusha/LushaCookieHealthBanner.tsx, supabase/functions/_shared/__tests__/cors.test.ts | reimplementar a partir do commit `96ca88dac` |
| G092 | F1 | #391 `ea1174abb` | ci(workflows): trava fiel, cobertura cobrada, aviso de falha e 6 porto | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 5 · .husky/commit-msg, vitest.config.ts | reimplementar a partir do commit `ea1174abb` |
| G093 | F1 | #389 `147987934` | chore(banco): versiona a medicao de tamanho das maiores tabelas | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 15 · exist-mas-dif: 1 · package.json, scripts/medir-tamanho-relacoes.sh | dependência já resolvida em outra versão na main |
| G094 | F1 | #388 `973f59820` | feat(ui): mostra o motivo quando uma empresa nao pode ser enriquecida | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 16 · exist-mas-dif: 0 · src/components/lux/integrations/EmailAccountsAuditPanel.tsx, src/components/lux/integrations/EmailSyncHistorySheet.tsx | reimplementar a partir do commit `973f59820` |
| G095 | F1 | #387 `2aa811028` | feat(lgpd): teto de gasto por organizacao, direito de eliminacao e MFA | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 21 · exist-mas-dif: 1 · src/App.tsx, src/components/lux/LushaIntelligenceView.tsx | reimplementar a partir do commit `2aa811028` |
| G096 | F1 | #386 `c041f536b` | fix(status): divulga incidente so por escolha de admin e fecha vazamen | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 9 · exist-mas-dif: 0 · src/components/lux/auth/LoginCard.tsx, src/components/lux/monitoring/IncidentsPanel.tsx | reimplementar a partir do commit `c041f536b` |
| G097 | F1 | #384 `593abd871` | fix(ipc): garante um unico perfil de cliente ideal ativo por organizac | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 29 · exist-mas-dif: 0 · scripts/sql/security-definer-allowlist.txt, src/components/lux/CampaignsView.tsx | reimplementar a partir do commit `593abd871` |
| G098 | F1 | #383 `e7a5d098b` | fix(layout): filtra o menu e a paleta de comandos pelo papel (etapa 16 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 9 · exist-mas-dif: 0 · scripts/sql/security-definer-allowlist.txt, src/components/lux/CommandPalette.tsx | reimplementar a partir do commit `e7a5d098b` |
| G099 | F1 | #382 `c46ed6ad4` | fix(multi-tenant): fila de raspagem pelo wrapper e guarda automatica d | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 6 · exist-mas-dif: 0 · scripts/ci/check-org-wrapper.mjs, scripts/ci/org-wrapper-baseline.json | reimplementar a partir do commit `c46ed6ad4` |
| G100 | F1 | #381 `b6f380c14` | chore(inventario): le os agendamentos pg_cron declarados nas migration | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 11 · exist-mas-dif: 0 · inventario/estado/README.md, inventario/estado/crons.json | reimplementar a partir do commit `b6f380c14` |
| G101 | F1 | #380 `2b5fad091` | fix(ipc): uma formula de pontuacao, com os pesos da tela valendo (etap | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 5 · exist-mas-dif: 1 · supabase/functions/_shared/domain/ipc/__tests__/normalizarCriterios.test.ts, supabase/functions/_shared/domain/ipc/__tests__/pondera | reimplementar a partir do commit `2b5fad091` |
| G102 | F1 | #379 `ddcf51d1a` | chore(banco): registrar a sobreposição com a PR #376 no índice de rete | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 25 · exist-mas-dif: 1 · src/components/lux/integrations/ApiDocsCard.tsx, src/integrations/supabase/__tests__/org-scoped-tables.fixture.json | reimplementar a partir do commit `ddcf51d1a` |
| G103 | F1 | #378 `9bdbd338b` | fix(instagram): limita a espera do cliente Hiker dentro da invocacao | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 15 · exist-mas-dif: 0 · supabase/functions/_shared/__tests__/fetch-timeout.test.ts, supabase/functions/_shared/__tests__/hiker-espera-invocacao.test.ts | reimplementar a partir do commit `9bdbd338b` |
| G104 | F1 | #377 `c94f395c5` | fix(filas): teto de tentativas, dedup atomica e disjuntor de webhook | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 7 · exist-mas-dif: 0 · supabase/functions/_shared/__tests__/webhook-backoff.test.ts, supabase/functions/_shared/webhook-backoff.ts | reimplementar a partir do commit `c94f395c5` |
| G105 | F1 | #376 `b6ee8adc3` | infra(db): deduplicar indices e criar os que faltam por organizacao | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 6 · exist-mas-dif: 0 · supabase/config.toml, supabase/migrations/20261202053000_indices_dedupe_automation_execution_logs.sql | reimplementar a partir do commit `b6ee8adc3` |
| G106 | F1 | #372 `8dc5fc3b3` | Merge branch 'main' into dependabot/npm_and_yarn/producao-minor-patch- | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G107 | F1 | #368 `fe234f4e5` | chore: inventario do estado real [auto] | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · inventario/estado/edges.json | reimplementar a partir do commit `fe234f4e5` |
| G108 | F1 | #365 `e357fca8d` | chore(deps)(deps-dev): bump the desenvolvimento group across 1 directo | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G109 | F1 | #364 `7b734ba86` | chore(deps)(deps): bump leaflet.markercluster from 1.5.3 to 2.0.0 | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G110 | F1 | #363 `9ae8c1822` | chore(deps)(deps): bump the producao-minor-patch group across 1 direct | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G111 | F1 | #362 `651cc0c57` | fix(monitoramento): avisa quando uma rotina agendada deixa de rodar (e | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · supabase/migrations/20261130100000_alerta_cron_parado.sql | reimplementar a partir do commit `651cc0c57` |
| G112 | F1 | #361 `676f7ab94` | test(e2e): usa .first() nos cliques da sidebar como o resto da suite | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 1 · e2e/lusha-smoke.spec.ts, e2e/navigation.spec.ts | reimplementar a partir do commit `676f7ab94` |
| G113 | F1 | #360 `1ae360aae` | chore: runbook de volta atras e correcao de qual plataforma serve prod | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 3 · AGENTS.md | reimplementar a partir do commit `1ae360aae` |
| G114 | F1 | #359 `1ae360aae` | chore: runbook de volta atras e correcao de qual plataforma serve prod | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 3 · AGENTS.md | reimplementar a partir do commit `1ae360aae` |
| G115 | F1 | #358 `971924316` | chore(ci): registra o check-mcp-bundle no contrato da automacao | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 2 · scripts/automation.config.json, scripts/ci/check-mcp-bundle.mjs | reimplementar a partir do commit `971924316` |
| G116 | F1 | #357 `e435a0c44` | docs: alinha estado atual, instrucoes e CI com o que foi medido | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 4 · AGENTS.md | reimplementar a partir do commit `e435a0c44` |
| G117 | F1 | #324 `159ce2761` | fix(rls): escopa por organizacao a exclusao de logs de automacao (etap | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · supabase/migrations/20261130070000_automation_logs_delete_escopo_organizacao.sql | reimplementar a partir do commit `159ce2761` |
| G118 | F1 | #322 `f543b6130` | chore(ci): registra o helper _db-guard.sh no contrato da automacao | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 7 · exist-mas-dif: 0 · scripts/_db-guard.sh, scripts/automation.config.json | reimplementar a partir do commit `f543b6130` |
| G119 | F1 | #321 `2725f1012` | fix: remove exec_sql do banco e troca por run_readonly_query (etapa 02 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 3 · exist-mas-dif: 0 · supabase/config.toml, supabase/functions/mcp-query/index.ts | reimplementar a partir do commit `2725f1012` |
| G120 | F1 | #320 `54bf421a4` | fix: modo admin do mcp-query so repassa rotas da lista branca (etapa 0 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · supabase/config.toml, supabase/functions/mcp-query/index.ts | reimplementar a partir do commit `54bf421a4` |
| G121 | F1 | #319 `d7579c09c` | fix: mcp-query passa a exigir JWT + papel admin e bloqueia escrita (et | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · supabase/config.toml, supabase/functions/mcp-query/index.ts | reimplementar a partir do commit `d7579c09c` |
| G122 | F1 | #318 `dbf948c05` | docs: prova das etapas 102, 103 e 104 em banco local | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 2 · supabase/migrations/20261130052000_deals_closed_at_backfill.sql | reimplementar a partir do commit `dbf948c05` |
| G123 | F1 | #317 `f11543d26` | feat: preenche closed_at do historico de negocios ja fechados | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · supabase/migrations/20261130052000_deals_closed_at_backfill.sql | reimplementar a partir do commit `f11543d26` |
| G124 | F1 | #316 `02d5c45f3` | fix: closed_at passa a ser gravado quando o negocio entra em ganho ou  | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · supabase/migrations/20261130050000_deals_closed_at_automatico.sql | reimplementar a partir do commit `02d5c45f3` |
| G125 | F1 | #315 `478f95226` | fix: interruptor Places API (New) grava pela RPC e worker respeita a f | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 5 · exist-mas-dif: 0 · src/components/lux/PlacesApiNewToggle.tsx, src/components/lux/__tests__/PlacesApiNewToggle.test.tsx | reimplementar a partir do commit `478f95226` |
| G126 | F1 | #314 `b6b71c434` | fix(tipos): declara a RPC dismiss_retry_advisory no types gerado | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 3 · exist-mas-dif: 0 · src/components/lux/monitoring/RetryPolicyAdvisoriesPanel.tsx, src/integrations/supabase/types.ts | reimplementar a partir do commit `b6b71c434` |
| G127 | F1 | #313 `fc7abea77` | fix: so administrador manda registro para a lixeira (etapa 129) | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · supabase/migrations/20261130010000_soft_delete_somente_admin.sql | reimplementar a partir do commit `fc7abea77` |
| G128 | F1 | #311 `e6beacc38` | fix(auditoria): violacao de organizacao passa a ser gravada de verdade | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 4 · exist-mas-dif: 0 · src/integrations/supabase/types.ts, src/lib/__tests__/orgErrorHandler.audit.test.ts | reimplementar a partir do commit `e6beacc38` |
| G129 | F1 | #310 `f360a1ce1` | fix(auditoria): papeis, allowlist e organizacao passam a deixar rastro | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · supabase/migrations/20261130001500_auditoria_user_roles_ip_allowlist_organizations.sql | reimplementar a partir do commit `f360a1ce1` |
| G130 | F1 | #309 `3052f0158` | fix(painel): contadores ignoram a lixeira e calculam o dia de Brasilia | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · supabase/migrations/20261130000000_dashboard_stats_lixeira_fuso.sql | reimplementar a partir do commit `3052f0158` |
| G131 | F1 | #308 `4d2e0780f` | fix(deals): exige motivo da perda na entrada de etapa perdida (etapa 1 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · supabase/migrations/20261128230000_deals_motivo_perda_obrigatorio.sql | reimplementar a partir do commit `4d2e0780f` |
| G132 | F1 | #307 `68433b861` | fix(negocios): grava a data de fechamento automaticamente (etapa 100 / | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 1 · supabase/migrations/20261128210000_deals_closed_at_automatico.sql | reimplementar a partir do commit `68433b861` |
| G133 | F1 | #300 `a77275e6e` | fix(fluxos): escopo por organizacao e por execucao na pontuacao do mot | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 3 · exist-mas-dif: 1 · src/components/lux/ICPConfigView.tsx, src/lib/api/workflows.ts | reimplementar a partir do commit `a77275e6e` |
| G134 | F1 | #295 `a921b48e4` | fix(deals): exige motivo da perda na entrada de etapa perdida (etapa 1 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 6 · exist-mas-dif: 1 · src/components/lux/DealsView.tsx, src/components/lux/deals/DealDetailDrawer.tsx | reimplementar a partir do commit `a921b48e4` |
| G135 | F1 | #292 `aa5386b6b` | chore(automacao): registra o levantamento da etapa 101 no catalogo de  | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 2 · scripts/automation.config.json, scripts/closed-at-levantamento.py | reimplementar a partir do commit `aa5386b6b` |
| G136 | F1 | #289 `9d80095bc` | fix(pontuacao): unifica o limite de lead qualificado em 60 (etapa 099) | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 5 · exist-mas-dif: 1 · src/components/lux/automations/CompanyAutomationTable.tsx, src/components/lux/company-filters-utils.ts | reimplementar a partir do commit `9d80095bc` |
| G137 | F1 | #283 `179a2d170` | feat(campanha): reserva o destinatario antes de enviar o e-mail | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 8 · exist-mas-dif: 0 · src/components/lux/campaigns/CampaignTrackingDrawer.tsx, src/components/lux/monitoring/ReaperHistoryPanel.tsx | reimplementar a partir do commit `179a2d170` |
| G138 | F1 | #282 `73a6d1f97` | fix(reaper): destrava entregas de webhook, CNPJ e Bitrix presas | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 5 · exist-mas-dif: 0 · src/components/lux/monitoring/ReaperHistoryPanel.tsx, src/hooks/useReaperHistory.ts | reimplementar a partir do commit `73a6d1f97` |
| G139 | F1 | #266 `924b75b6a` | fix(raspagem): so atualiza jobs da propria organizacao na listagem | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 1 · supabase/functions/gmaps-proxy/__tests__/nao-importa-jobs-alheios.test.ts, supabase/functions/gmaps-proxy/index.ts | reimplementar a partir do commit `924b75b6a` |
| G140 | F1 | #263 `bd9507910` | fix(raspagem): so atualiza jobs da propria organizacao na listagem (#2 | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 8 · exist-mas-dif: 1 · supabase/functions/_shared/__tests__/scrape-results-save.test.ts, supabase/functions/_shared/scrape-results-save.ts | reimplementar a partir do commit `bd9507910` |
| G141 | F1 | #261 `0e48992f8` | fix(raspagem): sincronizacao reconcilia em vez de refazer a busca paga | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 7 · exist-mas-dif: 1 · supabase/functions/_shared/__tests__/scrape-results-save.test.ts, supabase/functions/_shared/scrape-results-save.ts | reimplementar a partir do commit `0e48992f8` |
| G142 | F1 | #253 `522ae2ce4` | fix(quota): classifica api_org_rate_limits no registro multi-tenant | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 3 · exist-mas-dif: 1 · src/integrations/supabase/__tests__/org-scoped-tables.fixture.json, src/integrations/supabase/withOrg.ts | reimplementar a partir do commit `522ae2ce4` |
| G143 | F1 | #251 `025a08d4b` | fix: contagem de tentativas de login atomica no banco (etapa 037) | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 1 · supabase/functions/auth-rate-limit/index.ts, supabase/migrations/20261126050000_contagem_atomica_de_login.sql | reimplementar a partir do commit `025a08d4b` |
| G144 | F1 | #247 `f4efb1e50` | fix(seguranca): troca a guarda por nome das policies por definicao exp | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 6 · exist-mas-dif: 1 · scripts/check-migrations.sh, supabase/migrations/20261124070000_baseline_drift_schema_logico.sql | reimplementar a partir do commit `f4efb1e50` |
| G145 | F1 | #245 `93fc4d512` | fix(mcp): recusa comando multiplo no canal de consulta (etapa 027) | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 3 · exist-mas-dif: 2 · supabase/config.toml, supabase/functions/mcp-query/index.ts | reimplementar a partir do commit `93fc4d512` |
| G146 | F1 | #244 `1f787c359` | fix(db): expurgo de health_checks que a antiga edge nunca conseguiu fa | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · supabase/migrations/20261125233000_prune_health_checks.sql | reimplementar a partir do commit `1f787c359` |
| G147 | F1 | #228 `c705b6d92` | fix(ci): guards de banco falham fechado por evento, sem travar PR | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 9 · exist-mas-dif: 2 · scripts/check-anon-grants-view.sh, scripts/check-audit-triggers.sh | reimplementar a partir do commit `c705b6d92` |
| G148 | F1 | #199 `2ff673d23` | feat(alerta): baixa o limite critico de p95 da API publica para 800 ms | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · supabase/migrations/20261125104500_api_alert_p95_800ms.sql | reimplementar a partir do commit `2ff673d23` |
| G149 | F1 | #176 `bf7d8666f` | chore: inventario do estado real [auto] | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · inventario/estado/edges.json | reimplementar a partir do commit `bf7d8666f` |
| G150 | F1 | #164 `db41bb722` | chore(deps)(deps): bump framer-motion from 12.38.0 to 14.14.0 | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G151 | F1 | #163 `c3dbcba26` | chore(deps)(deps): bump tailwind-merge from 2.6.0 to 3.7.1 | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G152 | F1 | #162 `e9162ae94` | chore(deps)(deps): bump @hookform/resolvers from 3.10.0 to 7.0.7 | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G153 | F1 | #161 `87c06a6c2` | chore(deps)(deps-dev): bump the desenvolvimento group across 1 directo | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G154 | F1 | #160 `0e9a10e8f` | chore(deps)(deps): bump the producao-minor-patch group across 1 direct | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G155 | F1 | #148 `f55f24159` | Merge remote-tracking branch 'origin/main' into claude/feat-warmup-thr | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 9 · exist-mas-dif: 1 · scripts/sql/security-definer-allowlist.txt, src/components/lux/SettingsView.tsx | reimplementar a partir do commit `f55f24159` |
| G156 | F1 | #139 `8a2906c37` | chore: integra IP allowlist, sessoes, audit export, DSAR e DLP | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 19 · exist-mas-dif: 0 · src/components/lux/SettingsView.tsx, src/components/lux/settings/ActiveSessionsPanel.tsx | reimplementar a partir do commit `8a2906c37` |
| G157 | F1 | #138 `3dd0e1173` | feat(security): DLP com mascaramento de PII configuravel por organizac | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 7 · exist-mas-dif: 0 · src/components/lux/SettingsView.tsx, src/components/lux/settings/PiiMaskingPanel.tsx | reimplementar a partir do commit `3dd0e1173` |
| G158 | F1 | #137 `b2757eaa5` | feat(security): DSAR e direito ao esquecimento (LGPD/GDPR) | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 7 · exist-mas-dif: 0 · src/components/lux/SettingsView.tsx, src/components/lux/settings/DsarPanel.tsx | reimplementar a partir do commit `b2757eaa5` |
| G159 | F1 | #136 `950111cda` | chore: integra export de audit log para SIEM | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 13 · exist-mas-dif: 0 · src/components/lux/SettingsView.tsx, src/components/lux/settings/ActiveSessionsPanel.tsx | reimplementar a partir do commit `950111cda` |
| G160 | F1 | #135 `76589a9fa` | feat(security): export de audit log para SIEM (gap 2.8) | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 5 · exist-mas-dif: 0 · src/components/lux/SettingsView.tsx, src/components/lux/settings/AuditLogExportPanel.tsx | reimplementar a partir do commit `76589a9fa` |
| G161 | F1 | #134 `e3046f5f4` | feat(security): gestao de sessoes ativas com revogacao (gap 2.8) | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 5 · exist-mas-dif: 0 · src/components/lux/SettingsView.tsx, src/components/lux/settings/ActiveSessionsPanel.tsx | reimplementar a partir do commit `e3046f5f4` |
| G162 | F1 | #133 `19d5141d5` | feat(security): ip allowlist por organizacao (gap 2.8) | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 7 · exist-mas-dif: 0 · src/components/lux/SettingsView.tsx, src/components/lux/settings/IpAllowlistPanel.tsx | reimplementar a partir do commit `19d5141d5` |
| G163 | F1 | #132 `ad73e18ca` | chore: ordena fixture de tabelas org-scoped | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 33 · exist-mas-dif: 0 · src/App.tsx, src/components/lux/AnalyticsView.tsx | reimplementar a partir do commit `ad73e18ca` |
| G164 | F1 | #131 `c7570c9b9` | feat(status): pagina publica de status com incidentes | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 9 · exist-mas-dif: 0 · src/App.tsx, src/components/lux/monitoring/IncidentsPanel.tsx | reimplementar a partir do commit `c7570c9b9` |
| G165 | F1 | #130 `af662f8c1` | feat(campaigns): biblioteca de templates de email compartilhados | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 9 · exist-mas-dif: 0 · src/components/lux/CampaignsView.tsx, src/components/lux/campaigns/CampaignFormFields.tsx | reimplementar a partir do commit `af662f8c1` |
| G166 | F1 | #129 `38c151a75` | feat(nps): NPS e CSAT com link publico de resposta | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 9 · exist-mas-dif: 0 · src/App.tsx, src/components/lux/AnalyticsView.tsx | reimplementar a partir do commit `38c151a75` |
| G167 | F1 | #128 `a16b23849` | feat(analytics): implementa ranking de performance da equipe | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 11 · exist-mas-dif: 0 · src/components/lux/AnalyticsView.tsx, src/components/lux/analytics/GoalsTab.tsx | reimplementar a partir do commit `a16b23849` |
| G168 | F1 | #127 `006293bd8` | fix(migrations): adiciona GRANT em deal_lost_reasons e na view de esta | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 9 · exist-mas-dif: 0 · src/components/lux/DealsView.tsx, src/components/lux/deals/DealDetailDrawer.tsx | reimplementar a partir do commit `006293bd8` |
| G169 | F1 | #120 `2422c1a15` | infra: agenda instagram-worker a cada minuto | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · supabase/migrations/20261122140000_cron_instagram_worker.sql | reimplementar a partir do commit `2422c1a15` |
| G170 | F1 | #93 `0ca247538` | test: config sem as 5 entradas publicas | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · supabase/functions/cnpj-enrich-worker/index.ts | reimplementar a partir do commit `0ca247538` |
| G171 | F1 | #59 `9c8a792dd` | chore(deps)(deps): bump tinypool, @vitest/coverage-v8 and vitest | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G172 | F1 | #57 `6a6dab649` | chore(deps)(deps-dev): bump vite from 5.4.21 to 8.3.8 | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G173 | F1 | #56 `39fbbca5a` | chore(deps)(deps): bump @vitest/mocker, @vitest/coverage-v8 and vitest | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G174 | F1 | #54 `5e53fc702` | ci: probe de disparo em branch propria | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · package-lock.json | dependência já resolvida em outra versão na main |
| G175 | F1 | #53 `2d3ed3bbb` | chore(deps)(deps): bump glob, sucrase and @vitest/coverage-v8 | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G176 | F1 | #52 `b42aa7b36` | chore(deps)(deps): bump zod and puppeteer | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G177 | F1 | #50 `8adeedb3c` | ci: verifica disparo de check no head atual | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · package-lock.json | dependência já resolvida em outra versão na main |
| G178 | F1 | #47 `53bd946e9` | chore(deps)(deps): bump react-router-dom from 6.30.4 to 7.18.5 | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G179 | F1 | #46 `f1f9b9519` | chore(deps)(deps-dev): bump the desenvolvimento group across 1 directo | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G180 | F1 | #45 `c2075884e` | chore(deps)(deps): bump hono from 4.12.32 to 4.13.18 | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 1 · exist-mas-dif: 0 · package-lock.json | dependência já resolvida em outra versão na main |
| G181 | F1 | #44 `68bc05b31` | chore(deps)(deps): bump the producao-minor-patch group across 1 direct | B | conteúdo comparado arquivo a arquivo: ausentes_fora: 2 · exist-mas-dif: 0 · package-lock.json, package.json | dependência já resolvida em outra versão na main |
| G182 | F1 | #26 `14e07ef9d` | fix(manutencao): alinha scripts ao lint e à formatação locais | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 12 · exist-mas-dif: 0 · .husky/pre-commit, package.json | reimplementar a partir do commit `14e07ef9d` |
| G183 | F1 | #25 `bba53f98a` | fix(manutencao): alinha scripts ao lint e à formatação locais | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 12 · exist-mas-dif: 0 · .husky/pre-commit, package.json | reimplementar a partir do commit `bba53f98a` |
| G184 | F1 | #1 `4c4e8226a` | fix: escopa acesso a dados pela organização ativa (multi-tenant) | C | conteúdo comparado arquivo a arquivo: ausentes_fora: 61 · exist-mas-dif: 0 · .gitignore, .npmrc | reimplementar a partir do commit `4c4e8226a` |


## F1 (b) - as 66 entregas fechadas que faltavam no bloco de cima

Mesmo ramo, mesma prova, mesma data. Somadas as 202 linhas G001-G202 de cima, fecham as 266.

| Item | Fonte | Origem | O que faz | Veredito | Evidencia | Destino |
|---|---|---|---|---|---|---|
| G185 F1 | #42 `8aa576dc9` | chore(ci): bump the acoes group across 1 directory with 7 updates | B | nenhum arquivo de codigo fora de docs/workflow | documentacao ja absorvida; preservar a tag do ramo |
| G186 F1 | #49 `8fc5df711` | chore(deps)(deps): bump qs from 6.15.3 to 6.17.1 | B | nenhum arquivo de codigo fora de docs/workflow | documentacao ja absorvida; preservar a tag do ramo |
| G187 F1 | #254 `4b9c6839d` | chore(infra): ambiente Production, segredo de painel verificado e acti | B | nenhum arquivo de codigo fora de docs/workflow | documentacao ja absorvida; preservar a tag do ramo |
| G188 F1 | #264 `4814fddc5` | infra(cron): agenda o entregador de webhooks (etapa 056) — AGUARDA APR | A | conteudo dos arquivos de codigo IDENTICO ao da main (git diff arquivo a arquivo vazio) | nada a fazer; preservar a tag do ramo |
| G189 F1 | #265 `66be11b79` | fix(raspagem): sincronizacao reconcilia em vez de refazer a busca paga | C | ausentes_na_main=0 diferentes=2 - 2 arq - supabase/functions/gmaps-proxy/__tests__/sync-sem-consulta-dupla.test.ts | reimplementar a partir do commit `66be11b790` |
| G190 F1 | #286 `c0fc8ce26` | chore(docs): corrige a afirmação de que exec_sql não tem chamador (eta | B | nenhum arquivo de codigo fora de docs/workflow | documentacao ja absorvida; preservar a tag do ramo |
| G191 F1 | #291 `6a1ae1955` | fix(negocios): grava a data de fechamento automaticamente (etapa 100) | B | nenhum arquivo de codigo fora de docs/workflow | documentacao ja absorvida; preservar a tag do ramo |
| G192 F1 | #294 `4a3ca5bc5` | feat(deals): exige motivo da perda ao mover negocio para etapa perdida | C | ausentes_na_main=0 diferentes=2 - 5 arq - src/components/lux/DealsView.tsx | reimplementar a partir do commit `4a3ca5bc55` |
| G193 F1 | #323 `0ea040da8` | chore(qa): progresso das etapas 001, 026-029 e bloqueio da 002 | B | nenhum arquivo de codigo fora de docs/workflow | documentacao ja absorvida; preservar a tag do ramo |
| G194 F1 | #342 `f9f6814e5` | fix: falha na verificacao de saude Lusha deixa de responder 200 (etapa | B | nenhum arquivo de codigo fora de docs/workflow | documentacao ja absorvida; preservar a tag do ramo |
| G195 F1 | #540 `497e72d55` | fix(ci): lane de concurrency por PR no deploy de edge functions | B | nenhum arquivo de codigo fora de docs/workflow | documentacao ja absorvida; preservar a tag do ramo |
| G196 F1 | #544 `3fb904d27` | docs(sc12): baseline de performance medido e orçamento | B | nenhum arquivo de codigo fora de docs/workflow | documentacao ja absorvida; preservar a tag do ramo |
| G197 F1 | #545 `237609247` | docs(sc14): ciclo de vida de lead, negócio e campanha | B | nenhum arquivo de codigo fora de docs/workflow | documentacao ja absorvida; preservar a tag do ramo |
| G198 F1 | #565 `8e70a4057` | docs(qa): fecha itens 129, 146 e 147 do plano 001-147 | B | nenhum arquivo de codigo fora de docs/workflow | documentacao ja absorvida; preservar a tag do ramo |
| G199 F1 | #593 `a7ba3e645` | docs(edge): corrige cobertura real dos padrões comuns das edge functio | B | nenhum arquivo de codigo fora de docs/workflow | documentacao ja absorvida; preservar a tag do ramo |
| G200 F1 | #594 `36f55a195` | docs(qa): situação real dos achados e aviso no retrato defasado de 202 | B | nenhum arquivo de codigo fora de docs/workflow | documentacao ja absorvida; preservar a tag do ramo |
| G201 F1 | #604 `a5d61b5d6` | infra(ci): roda o job de RLS tests no agendamento diário (achado SC9) | B | nenhum arquivo de codigo fora de docs/workflow | documentacao ja absorvida; preservar a tag do ramo |
| G202 F1 | #721 `1cb603fff` | docs: resgate de DDL de bancos Docker orfaos (so preservacao, sem merg | B | nenhum arquivo de codigo fora de docs/workflow | documentacao ja absorvida; preservar a tag do ramo |
| G203 F1 | #762 `5d7215858` | fix(avisos): todo aviso de erro passa pela traducao em PT-BR (E047 / A | C | ausentes_na_main=0 diferentes=16 - 66 arq - src/components/lux/DealsView.tsx | reimplementar a partir do commit `5d72158588` |
| G204 F1 | #767 `fce6185d5` | fix(acessibilidade): cartões abrem pelo teclado e botão de ícone tem n | C | ausentes_na_main=0 diferentes=6 - 13 arq - src/components/lux/ActivityFeed.tsx | reimplementar a partir do commit `fce6185d50` |
| G205 F1 | #772 `7475b2f60` | Contrato de entrada das edge functions: formato único de 422, schema z | C | ausentes_na_main=0 diferentes=55 - 117 arq - src/hooks/useCnpjEnrich.ts | reimplementar a partir do commit `7475b2f608` |
| G206 F1 | #776 `03b6da95c` | feat(mapa): centro do raio escolhido pelo usuario (E094) | C | ausentes_na_main=0 diferentes=2 - 9 arq - src/components/lux/CompaniesMapView.tsx | reimplementar a partir do commit `03b6da95c4` |
| G207 F1 | #777 `fddc4f941` | chore(front): remove 9 funcoes e tipos sem uso (E097) | C | ausentes_na_main=0 diferentes=9 - 20 arq - src/components/lux/__tests__/DashboardView.test.tsx | reimplementar a partir do commit `fddc4f9416` |
| G208 F1 | #782 `a52b5c71c` | fix(oraculo): guarda a preferência de aviso na conta, não no navegador | C | ausentes_na_main=0 diferentes=2 - 5 arq - src/components/lux/LushaIntelligenceView.tsx | reimplementar a partir do commit `a52b5c71cf` |
| G209 F1 | #783 `1f8b964c0` | feat(empresas): filtro Sem CNPJ e aviso na ficha da empresa (E101) | C | ausentes_na_main=1 diferentes=5 - 6 arq - src/components/lux/CompaniesView.tsx | reimplementar a partir do commit `1f8b964c02` |
| G210 F1 | #784 `b7ee83bb0` | fix(edge): limitar o tamanho das 2 leituras de sites de terceiros (E15 | C | ausentes_na_main=0 diferentes=1 - 8 arq - supabase/functions/_shared/__tests__/corpo-de-terceiro-com-teto.test.ts | reimplementar a partir do commit `b7ee83bb03` |
| G211 F1 | #785 `516549acf` | fix(workflow-engine): passo de webhook das automações acha o destino c | C | ausentes_na_main=0 diferentes=2 - 2 arq - supabase/functions/_shared/__tests__/workflow-steps.test.ts | reimplementar a partir do commit `516549acfb` |
| G212 F1 | #792 `3c2de4c09` | fix(permissoes): "restaurar padrão" pede confirmação antes de apagar a | A | conteudo dos arquivos de codigo IDENTICO ao da main (git diff arquivo a arquivo vazio) | nada a fazer; preservar a tag do ramo |
| G213 F1 | #797 `10ad09a33` | fix(front): painéis mostram falha de leitura e lixeira da execução ped | C | ausentes_na_main=0 diferentes=5 - 7 arq - src/components/lux/lusha/OracleV2Panel.tsx | reimplementar a partir do commit `10ad09a331` |
| G214 F1 | #799 `221f03d95` | chore: ignora a pasta coverage/ gerada pela catraca de testes | A | conteudo dos arquivos de codigo IDENTICO ao da main (git diff arquivo a arquivo vazio) | nada a fazer; preservar a tag do ramo |
| G215 F1 | #804 `bac4dbd9a` | feat(uso-diario): atalho Alt+→, empresa no contato e progresso do aque | C | ausentes_na_main=0 diferentes=7 - 7 arq - src/components/lux/KeyboardShortcutsDialog.tsx | reimplementar a partir do commit `bac4dbd9a3` |
| G216 F1 | #805 `7d57b7d5f` | feat(monitoramento): aba Execucoes em componente proprio (E112/A-111) | C | ausentes_na_main=0 diferentes=2 - 3 arq - src/components/lux/monitoring/ExecucoesTab.tsx | reimplementar a partir do commit `7d57b7d5f4` |
| G217 F1 | #806 `a74af5127` | feat(lusha): mapa de abas e componentes de tela proprios (E112/A-111) | C | ausentes_na_main=3 diferentes=1 - 5 arq - src/components/lux/LushaIntelligenceView.tsx | reimplementar a partir do commit `a74af51272` |
| G218 F1 | #807 `59f31f709` | refactor(lusha): card Nova busca em componente proprio (E112/A-111) | C | ausentes_na_main=3 diferentes=2 - 6 arq - src/components/lux/LushaIntelligenceView.tsx | reimplementar a partir do commit `59f31f709a` |
| G219 F1 | #809 `bca20ae31` | refactor(lusha): separa o historico de buscas em hook e componente (E1 | C | ausentes_na_main=0 diferentes=3 - 4 arq - src/components/lux/LushaIntelligenceView.tsx | reimplementar a partir do commit `bca20ae317` |
| G220 F1 | #811 `0c686bd5c` | refactor(lusha): extrai busca, resultados e notificações da view do Or | C | ausentes_na_main=0 diferentes=5 - 5 arq - src/components/lux/LushaIntelligenceView.tsx | reimplementar a partir do commit `0c686bd5c0` |
| G221 F1 | #812 `d49f46c5f` | chore(plano): marca E109, E110 e E111 como concluídas | B | nenhum arquivo de codigo fora de docs/workflow | documentacao ja absorvida; preservar a tag do ramo |
| G222 F1 | #814 `15cdf01d1` | fix(avisos): tradução no aviso padrão e acentos quebrados (E047) | C | ausentes_na_main=0 diferentes=6 - 8 arq - src/components/lux/IntentSignalsView.tsx | reimplementar a partir do commit `15cdf01d12` |
| G223 F1 | #816 `fdd73cb2a` | fix(acessibilidade): abrir cartões pelo teclado e nomear blocos (E090) | C | ausentes_na_main=1 diferentes=21 - 22 arq - src/components/lux/ActivityFeed.tsx | reimplementar a partir do commit `fdd73cb2a2` |
| G224 F1 | #818 `6a662b57a` | feat(e094): escolher o centro do raio no mapa | C | ausentes_na_main=2 diferentes=5 - 7 arq - src/components/lux/CompaniesMapView.tsx | reimplementar a partir do commit `6a662b57a2` |
| G225 F1 | #820 `bc0922407` | chore(front): remover funcoes e tipos sem uso dos dados e papeis (E097 | C | ausentes_na_main=0 diferentes=10 - 23 arq - src/components/lux/__tests__/DashboardView.test.tsx | reimplementar a partir do commit `bc0922407c` |
| G226 F1 | #821 `c7db12d68` | chore(plano): marcar E090, E091 e E094–E097 como concluídas | B | nenhum arquivo de codigo fora de docs/workflow | documentacao ja absorvida; preservar a tag do ramo |
| G227 F1 | #823 `fc0ee881c` | feat(empresas): filtrar sem CNPJ e devolver a empresa para a fila ao p | C | ausentes_na_main=1 diferentes=7 - 8 arq - src/components/lux/CompaniesView.tsx | reimplementar a partir do commit `fc0ee881c1` |
| G228 F1 | #824 `82af7fe93` | feat(empresas): cnpj preenchido na ficha entra na fila de enriquecimen | A | conteudo dos arquivos de codigo IDENTICO ao da main (git diff arquivo a arquivo vazio) | nada a fazer; preservar a tag do ramo |
| G229 F1 | #825 `186c5dda1` | chore(integração): junta 6 PRs paradas da onda 4 (E099-E104) | C | ausentes_na_main=1 diferentes=12 - 24 arq - src/components/automation/WorkflowEditor.tsx | reimplementar a partir do commit `186c5dda16` |
| G230 F1 | #826 `2dd97378b` | chore(integração): junta as 6 PRs da divisão das telas da Lusha (E109- | C | ausentes_na_main=3 diferentes=13 - 18 arq - src/components/lux/LushaIntelligenceView.tsx | reimplementar a partir do commit `2dd97378b7` |
| G231 F1 | #827 `201591113` | chore(integracao): junta as 15 PRs da onda 5 na main atual | C | ausentes_na_main=0 diferentes=96 - 241 arq - .gitignore | reimplementar a partir do commit `2015911136` |
| G232 F1 | #828 `69c937b75` | chore(integracao): junta as 8 PRs da onda 6 (E090, E091, E094-E097) | C | ausentes_na_main=3 diferentes=41 - 59 arq - src/components/lux/ActivityFeed.tsx | reimplementar a partir do commit `69c937b75d` |
| G233 F1 | #830 `f901bb103` | feat(db): negócio herda a visibilidade da empresa (E106) | A | conteudo dos arquivos de codigo IDENTICO ao da main (git diff arquivo a arquivo vazio) | nada a fazer; preservar a tag do ramo |
| G234 F1 | #831 `830485e7c` | chore(front): remove 9 funções e tipos sem uso (E097) | C | ausentes_na_main=0 diferentes=3 - 20 arq - src/components/lux/__tests__/DashboardView.test.tsx | reimplementar a partir do commit `830485e7c4` |
| G235 F1 | #833 `ea624dc23` | fix(front): tira do navegador o detalhe técnico em produção (E197) | C | ausentes_na_main=2 diferentes=14 - 16 arq - scripts/ci/check-console-navegador.mjs | reimplementar a partir do commit `ea624dc232` |
| G236 F1 | #836 `bd9878e68` | fix(e197): tirar console.warn/error de producao e guardar no CI | C | ausentes_na_main=0 diferentes=8 - 10 arq - src/components/lux/CompaniesView.tsx | reimplementar a partir do commit `bd9878e688` |
| G237 F1 | #848 `2b13abab2` | [APROVAÇÃO DO DONO] ci(rotinas): guarda diário olha a produção e falha | B | nenhum arquivo de codigo fora de docs/workflow | documentacao ja absorvida; preservar a tag do ramo |
| G238 F1 | #852 `4ceb2707d` | docs(plano): registrar o que a leitura de e-mail exige de permissão (E | B | nenhum arquivo de codigo fora de docs/workflow | documentacao ja absorvida; preservar a tag do ramo |
| G239 F1 | #853 `186f2977f` | [APROVAÇÃO DO DONO] docs(infra): registra a publicação das funções e c | B | nenhum arquivo de codigo fora de docs/workflow | documentacao ja absorvida; preservar a tag do ramo |
| G240 F1 | #861 `a4649fb7a` | fix(lusha): rotulos de status nao citam mais o Bitrix (E188) | C | ausentes_na_main=0 diferentes=1 - 1 arq - src/components/lux/lusha/StatusBadge.tsx | reimplementar a partir do commit `a4649fb7a6` |
| G241 F1 | #863 `b041dfba4` | [APROVAÇÃO DO DONO] Empresas sem CNPJ + LGPD + contrato Singu: 6 etapa | C | ausentes_na_main=5 diferentes=18 - 23 arq - src/components/lux/CompaniesView.tsx | reimplementar a partir do commit `b041dfba4a` |
| G242 F1 | #866 `26b989540` | [AGUARDA CONFERÊNCIA] fix(workflow): motor executa os passos que o edi | A | conteudo dos arquivos de codigo IDENTICO ao da main (git diff arquivo a arquivo vazio) | nada a fazer; preservar a tag do ramo |
| G243 F1 | #876 `f43931f2e` | test(edge): garantir que todo Deno.test roda no vitest (E164) | C | ausentes_na_main=5 diferentes=19 - 24 arq - src/components/lux/CompaniesView.tsx | reimplementar a partir do commit `f43931f2ed` |
| G244 F1 | #881 `d24012a91` | [APROVAÇÃO DO DONO] console do cliente limpo em producao (E197) | B | nenhum arquivo de codigo fora de docs/workflow | documentacao ja absorvida; preservar a tag do ramo |
| G245 F1 | #909 `de6527290` | feat(ux): erro técnico deixa de aparecer no navegador do cliente (E197 | C | ausentes_na_main=0 diferentes=3 - 14 arq - src/components/lux/LushaIntelligenceView.tsx | reimplementar a partir do commit `de65272901` |
| G246 F1 | #927 `54b511adc` | fix(e197): console do cliente limpo em producao, com a guarda do CI fu | C | ausentes_na_main=0 diferentes=12 - 17 arq - src/components/lux/CompaniesView.tsx | reimplementar a partir do commit `54b511adca` |
| G247 F1 | #932 `fd01c5a82` | fix(e197): um unico auxiliar de erro no navegador e guarda do console  | C | ausentes_na_main=0 diferentes=3 - 20 arq - src/components/lux/CompaniesView.tsx | reimplementar a partir do commit `fd01c5a826` |
| G248 F1 | #936 `80f3292ba` | resgate: incorpora as PRs #867, #868, #869 e #898 fechadas sem merge ( | C | ausentes_na_main=22 diferentes=28 - 50 arq - e2e/rls-guarantees.spec.ts | reimplementar a partir do commit `80f3292baf` |
| G249 F1 | #937 `63e76d49a` | resgate: E193 (histórico de login paginado) com a linha do CHANGELOG g | C | ausentes_na_main=1 diferentes=5 - 6 arq - scripts/sql/check-auth-gates.sql | reimplementar a partir do commit `63e76d49ad` |
| G250 F1 | #939 `e75f4eaf5` | resgate: E197 sai do disco (rebase travado desde a sessão anterior) | C | ausentes_na_main=0 diferentes=11 - 16 arq - src/components/lux/CompaniesView.tsx | reimplementar a partir do commit `e75f4eaf5d` |


## F1 — grupos e o que muda na decisão

- **A (14):** #926, #898, #869, #868, #867, #793 — o commit da PR já está na main (as refs `origin/<ramo>` foram reapontadas para `1213710f3`); #795 — único arquivo, idêntico na main.
- **B (32):** todas as dependabot/`package.json` — a main tem outra versão resolvida; nenhuma entrega funcional se perde.
- **C de maior valor:** #923/#813 (migration `20261226103000_clique_vira_sinal_de_interesse.sql` **ausente** da main — é a E108/E109 do sinal de clique), #933/#902 (histórico de login completo — parcial), #914 (catraca de resposta de erro, 45 arquivos), #884/#794/#796 (E102/E103 — **já resgatados na main** por `3ef321600`, #886), #802 (atribuição por canal — `useAtribuicao.ts` existe, `AttributionTab.tsx` ausente), #778/#822 (timeline do contato — `ContactTimelinePanel.tsx` ausente).
- **C de banco/guarda:** #843, #845, #849, #854, #840, #842, #844, #846, #787, #786, #779, #780 (migrations e guards de segurança).
- **C histórico (antes de 2026-12):** #709, #643, #619, #606, #598, #584, #543, #392 — resgates já refeitos em ondas posteriores; conferir caso a caso antes de reimplementar.

## F2 - ramos de trabalho em `origin` (149)

Prova: `git merge-base origin/main origin/<ramo>` + `git diff --name-only` + `git diff <ramo>:<arq> origin/main:<arq>`, arquivo a arquivo.
Nenhum ramo foi apagado. Veredito por ramo:

| Item | Ramo | Veredito | Evidencia |
|---|---|---|---|
| R001 | `arquivo/261231/pr792` | A | 2 arquivos identicos ao da main |
| R002 | `arquivo/261231/pr799` | A | 1 arquivos identicos ao da main |
| R003 | `automation/graphify` | A | 2 arquivos identicos ao da main |
| R004 | `claude/chore-codigo-sem-uso-261225-2325` | A | 7 arquivos identicos ao da main |
| R005 | `claude/chore-e028-e030-verificacao-260101-2245` | A | 1 arquivos identicos ao da main |
| R006 | `claude/chore-gitignore-coverage-261226-0330` | A | 1 arquivos identicos ao da main |
| R007 | `claude/chore-pausa-expurgos-261225` | A | 1 arquivos identicos ao da main |
| R008 | `claude/feat-e086-crm-sem-correspondente-260104` | A | 2 arquivos identicos ao da main |
| R009 | `claude/feat-e106-negocio-herda-visibilidade-260101-2130` | A | 2 arquivos identicos ao da main |
| R010 | `claude/feat-e181-politica-operadores-260104` | A | 1 arquivos identicos ao da main |
| R011 | `claude/fix-csp-nominatim-261225-2325` | A | 3 arquivos identicos ao da main |
| R012 | `claude/fix-e054-logo-iniciais-260104` | A | 1 arquivos identicos ao da main |
| R013 | `claude/fix-e816-teclado-rotulos-261227-0900` | A | 1 arquivos identicos ao da main |
| R014 | `claude/fix-fila-instagram-251227-0430` | A | 2 arquivos identicos ao da main |
| R015 | `claude/fix-motor-automacao-261227-1800` | A | 4 arquivos identicos ao da main |
| R016 | `claude/fix-restaurar-padrao-permissoes-261226-0223` | A | 2 arquivos identicos ao da main |
| R017 | `claude/resgate-e197-932-261230` | A | 20 arquivos identicos ao da main |
| R018 | `copilot/fila-201-261226-1530` | A | 2 arquivos identicos ao da main |
| R019 | `copilot/fix-motor-automacao-fase-261229-2345` | A | 4 arquivos identicos ao da main |
| R020 | `arquivo/261231/pr793` | B | sem arquivo de codigo fora de docs/workflow |
| R021 | `arquivo/261231/pr795` | B | sem arquivo de codigo fora de docs/workflow |
| R022 | `arquivo/261231/pr812` | B | sem arquivo de codigo fora de docs/workflow |
| R023 | `chg/plano-csv-e150-e155-261229-1501` | B | sem arquivo de codigo fora de docs/workflow |
| R024 | `chg/plano-csv-progresso-260104` | B | sem arquivo de codigo fora de docs/workflow |
| R025 | `claude/chore-csv-e152-e155-261229-1635` | B | sem arquivo de codigo fora de docs/workflow |
| R026 | `claude/chore-e162-e168-testes-260104` | B | sem arquivo de codigo fora de docs/workflow |
| R027 | `claude/chore-guardas-ci-261227-1810` | B | sem arquivo de codigo fora de docs/workflow |
| R028 | `claude/chore-plano-docs-260101-1105` | B | sem arquivo de codigo fora de docs/workflow |
| R029 | `claude/chore-plano-e090-e091-260101-1235` | B | sem arquivo de codigo fora de docs/workflow |
| R030 | `claude/chore-plano-e094-e097-260101-1305` | B | sem arquivo de codigo fora de docs/workflow |
| R031 | `claude/chore-plano-e099-e112-251231-1510` | B | sem arquivo de codigo fora de docs/workflow |
| R032 | `claude/chore-plano-e109-e111-260101-0930` | B | sem arquivo de codigo fora de docs/workflow |
| R033 | `claude/docs-onda4-progresso-251231-0930` | B | sem arquivo de codigo fora de docs/workflow |
| R034 | `claude/docs-reg-e087-260104` | B | sem arquivo de codigo fora de docs/workflow |
| R035 | `claude/docs-varredura-front-261226-0236` | B | sem arquivo de codigo fora de docs/workflow |
| R036 | `claude/feat-e090-teclado-cartoes-260104` | B | sem arquivo de codigo fora de docs/workflow |
| R037 | `claude/feat-e091-desfazer-tarefa-260104` | B | sem arquivo de codigo fora de docs/workflow |
| R038 | `claude/feat-e093-laboratorio-260104` | B | sem arquivo de codigo fora de docs/workflow |
| R039 | `claude/fix-banco-acesso-261227-1810` | B | sem arquivo de codigo fora de docs/workflow |
| R040 | `claude/fix-banco-dados-261227-1810` | B | sem arquivo de codigo fora de docs/workflow |
| R041 | `claude/fix-changelog-unreleased-unico-261229` | B | sem arquivo de codigo fora de docs/workflow |
| R042 | `claude/fix-concurrency-validacao-261229-0405` | B | sem arquivo de codigo fora de docs/workflow |
| R043 | `claude/fix-e012-matriz-trava-260104` | B | sem arquivo de codigo fora de docs/workflow |
| R044 | `claude/infra-fila-ci-261226-1715` | B | sem arquivo de codigo fora de docs/workflow |
| R045 | `claude/infra-webhook-contract-version-261226-0225` | B | sem arquivo de codigo fora de docs/workflow |
| R046 | `computador_local` | B | sem arquivo de codigo fora de docs/workflow |
| R047 | `copilot/chore-e040-motor-automacao-261230-0220` | B | sem arquivo de codigo fora de docs/workflow |
| R048 | `copilot/fix-e197-878-30122203` | B | sem arquivo de codigo fora de docs/workflow |
| R049 | `main` | B | sem arquivo de codigo fora de docs/workflow |
| R050 | `_tmp862` | C | 94 arquivos; ausentes_na_main=0; diferentes=49 |
| R051 | `arquivo-878-261230` | C | 82 arquivos; ausentes_na_main=0; diferentes=9 |
| R052 | `arquivo/261231/lusha-incompleta-826` | C | 18 arquivos; ausentes_na_main=3; diferentes=13 |
| R053 | `arquivo/261231/pr767` | C | 13 arquivos; ausentes_na_main=0; diferentes=6 |
| R054 | `arquivo/261231/pr772` | C | 117 arquivos; ausentes_na_main=0; diferentes=55 |
| R055 | `arquivo/261231/pr776` | C | 9 arquivos; ausentes_na_main=0; diferentes=2 |
| R056 | `arquivo/261231/pr777` | C | 20 arquivos; ausentes_na_main=0; diferentes=9 |
| R057 | `arquivo/261231/pr782` | C | 5 arquivos; ausentes_na_main=0; diferentes=2 |
| R058 | `arquivo/261231/pr797` | C | 7 arquivos; ausentes_na_main=0; diferentes=5 |
| R059 | `arquivo/261231/pr806` | C | 5 arquivos; ausentes_na_main=3; diferentes=1 |
| R060 | `arquivo/261231/pr807` | C | 6 arquivos; ausentes_na_main=3; diferentes=2 |
| R061 | `arquivo/261231/pr809` | C | 4 arquivos; ausentes_na_main=0; diferentes=3 |
| R062 | `arquivo/261231/pr816` | C | 22 arquivos; ausentes_na_main=1; diferentes=21 |
| R063 | `arquivo/261231/pr820` | C | 23 arquivos; ausentes_na_main=0; diferentes=10 |
| R064 | `arquivo/261231/pr826` | C | 18 arquivos; ausentes_na_main=3; diferentes=13 |
| R065 | `arquivo/261231/pr827` | C | 241 arquivos; ausentes_na_main=0; diferentes=96 |
| R066 | `arquivo/261231/pr828` | C | 59 arquivos; ausentes_na_main=3; diferentes=41 |
| R067 | `claude/chore-codigo-sem-uso-dados-251228-2100` | C | 20 arquivos; ausentes_na_main=0; diferentes=9 |
| R068 | `claude/chore-csv-plano-lixo-260104-1200` | C | 18 arquivos; ausentes_na_main=0; diferentes=8 |
| R069 | `claude/chore-e096-sobras-260101-1245` | C | 3 arquivos; ausentes_na_main=0; diferentes=3 |
| R070 | `claude/chore-e097-funcoes-orfas-260101-1300` | C | 23 arquivos; ausentes_na_main=0; diferentes=10 |
| R071 | `claude/chore-e097-remover-orfaos-260101-2200` | C | 20 arquivos; ausentes_na_main=0; diferentes=3 |
| R072 | `claude/chore-e129-pin-supabase-js-261227-1040` | C | 94 arquivos; ausentes_na_main=0; diferentes=49 |
| R073 | `claude/chore-e180-ropa-operadores-261227-1140` | C | 23 arquivos; ausentes_na_main=5; diferentes=18 |
| R074 | `claude/chore-e192-docs-260102-1820` | C | 259 arquivos; ausentes_na_main=0; diferentes=98 |
| R075 | `claude/chore-integracao-lusha-260101-1730` | C | 18 arquivos; ausentes_na_main=3; diferentes=13 |
| R076 | `claude/chore-integracao-onda4-260101-1700` | C | 24 arquivos; ausentes_na_main=1; diferentes=12 |
| R077 | `claude/chore-integracao-onda5-260101-1800` | C | 241 arquivos; ausentes_na_main=0; diferentes=96 |
| R078 | `claude/chore-integracao-onda6-260101-1900` | C | 59 arquivos; ausentes_na_main=3; diferentes=41 |
| R079 | `claude/chore-levantamento-055-057-260102-2100` | C | 1 arquivos; ausentes_na_main=1; diferentes=0 |
| R080 | `claude/chore-testes-edge-obrigatorios-261226-0125` | C | 13 arquivos; ausentes_na_main=0; diferentes=1 |
| R081 | `claude/ci-e098-exportacao-sem-uso-260101-2100` | C | 3 arquivos; ausentes_na_main=0; diferentes=1 |
| R082 | `claude/ci-producao-x-main-261227-1300` | C | 3 arquivos; ausentes_na_main=0; diferentes=1 |
| R083 | `claude/feat-aba-laboratorio-251228-0100` | C | 1 arquivos; ausentes_na_main=0; diferentes=1 |
| R084 | `claude/feat-arrastar-passos-automacao-251229-2300` | C | 2 arquivos; ausentes_na_main=0; diferentes=2 |
| R085 | `claude/feat-centro-do-raio-251228-0200` | C | 9 arquivos; ausentes_na_main=0; diferentes=2 |
| R086 | `claude/feat-cores-do-tema-251227-1900` | C | 117 arquivos; ausentes_na_main=0; diferentes=49 |
| R087 | `claude/feat-ctrlak-abre-item-251227-0900` | C | 6 arquivos; ausentes_na_main=0; diferentes=5 |
| R088 | `claude/feat-desfazer-tarefa-251227-1500` | C | 24 arquivos; ausentes_na_main=0; diferentes=6 |
| R089 | `claude/feat-dividir-lusha-251231-1200` | C | 5 arquivos; ausentes_na_main=3; diferentes=1 |
| R090 | `claude/feat-dividir-oraculo-251231-1700` | C | 4 arquivos; ausentes_na_main=0; diferentes=3 |
| R091 | `claude/feat-e039-cancelar-retentar-260104` | C | 2 arquivos; ausentes_na_main=0; diferentes=1 |
| R092 | `claude/feat-e041-tipos-passo-260104` | C | 7 arquivos; ausentes_na_main=0; diferentes=2 |
| R093 | `claude/feat-e078-contato-site-260104` | C | 2 arquivos; ausentes_na_main=0; diferentes=2 |
| R094 | `claude/feat-e101-sem-cnpj-260104` | C | 5 arquivos; ausentes_na_main=0; diferentes=1 |
| R095 | `claude/feat-e150-leitor-de-corpo-260104` | C | 12 arquivos; ausentes_na_main=0; diferentes=11 |
| R096 | `claude/feat-e154-erro-lote2-261229-1502` | C | 44 arquivos; ausentes_na_main=0; diferentes=13 |
| R097 | `claude/feat-e197-erro-tecnico-260104` | C | 14 arquivos; ausentes_na_main=0; diferentes=3 |
| R098 | `claude/feat-etapas-funil-tipo-ordem-251230-2330` | C | 2 arquivos; ausentes_na_main=0; diferentes=2 |
| R099 | `claude/feat-extrair-card-nova-busca-251231-1500` | C | 6 arquivos; ausentes_na_main=3; diferentes=2 |
| R100 | `claude/feat-extrair-historico-lusha-251231-1620` | C | 4 arquivos; ausentes_na_main=0; diferentes=3 |
| R101 | `claude/feat-filtro-sem-cnpj-251229-1000` | C | 6 arquivos; ausentes_na_main=1; diferentes=5 |
| R102 | `claude/feat-historico-login-completo-260104` | C | 6 arquivos; ausentes_na_main=1; diferentes=5 |
| R103 | `claude/feat-importar-csv-excel-261225-2325` | C | 4 arquivos; ausentes_na_main=0; diferentes=1 |
| R104 | `claude/feat-ligar-tres-recursos-251231-1000` | C | 7 arquivos; ausentes_na_main=0; diferentes=7 |
| R105 | `claude/feat-sinal-clique-campanha-260101-0945` | C | 1 arquivos; ausentes_na_main=1; diferentes=0 |
| R106 | `claude/feat-timeline-contato-251229-0900` | C | 6 arquivos; ausentes_na_main=0; diferentes=2 |
| R107 | `claude/feat-venda-por-origem-canal-251230-2350` | C | 8 arquivos; ausentes_na_main=0; diferentes=2 |
| R108 | `claude/fix-acessibilidade-teclado-251227-1300` | C | 13 arquivos; ausentes_na_main=0; diferentes=6 |
| R109 | `claude/fix-achados-alta-auditoria-front-261226-0220` | C | 9 arquivos; ausentes_na_main=0; diferentes=3 |
| R110 | `claude/fix-aviso-oraculo-na-conta-261226-0125` | C | 5 arquivos; ausentes_na_main=0; diferentes=2 |
| R111 | `claude/fix-avisos-pt-br-251227-0330` | C | 66 arquivos; ausentes_na_main=0; diferentes=16 |
| R112 | `claude/fix-cards-painel-tendencias-251227-0200` | C | 2 arquivos; ausentes_na_main=0; diferentes=2 |
| R113 | `claude/fix-csv-formula-251227-0930` | C | 9 arquivos; ausentes_na_main=0; diferentes=2 |
| R114 | `claude/fix-e154-reaplicar-na-main-261229-1905` | C | 43 arquivos; ausentes_na_main=0; diferentes=8 |
| R115 | `claude/fix-e197-console-mensagens-260101-2310` | C | 16 arquivos; ausentes_na_main=2; diferentes=14 |
| R116 | `claude/fix-e197-console-producao-260102-2200` | C | 10 arquivos; ausentes_na_main=0; diferentes=8 |
| R117 | `claude/fix-google-login-botao-251225-2100` | C | 5 arquivos; ausentes_na_main=0; diferentes=2 |
| R118 | `claude/fix-logo-empresa-251227-1100` | C | 3 arquivos; ausentes_na_main=0; diferentes=3 |
| R119 | `claude/fix-lusha-historico-empresa-251225-2200` | C | 3 arquivos; ausentes_na_main=0; diferentes=3 |
| R120 | `claude/fix-matriz-permissoes-travadas-251226-2330` | C | 2 arquivos; ausentes_na_main=0; diferentes=2 |
| R121 | `claude/fix-paineis-escondem-falha-261226-0240` | C | 7 arquivos; ausentes_na_main=0; diferentes=5 |
| R122 | `claude/fix-teclado-e-rotulos-260101-1115` | C | 22 arquivos; ausentes_na_main=1; diferentes=21 |
| R123 | `claude/fix-tela-erro-versus-vazio-251226-2300` | C | 8 arquivos; ausentes_na_main=0; diferentes=5 |
| R124 | `claude/fix-telas-sobrepostas-261227-1850` | C | 13 arquivos; ausentes_na_main=3; diferentes=10 |
| R125 | `claude/fix-tendencias-painel-260101-1045` | C | 8 arquivos; ausentes_na_main=0; diferentes=6 |
| R126 | `claude/lote-261226-1631` | C | 20 arquivos; ausentes_na_main=0; diferentes=8 |
| R127 | `claude/refactor-e087-cliente-lusha-260104` | C | 3 arquivos; ausentes_na_main=0; diferentes=1 |
| R128 | `claude/refactor-e088-cliente-cnpja-260104` | C | 4 arquivos; ausentes_na_main=0; diferentes=1 |
| R129 | `claude/resgate-4fechadas-261230` | C | 50 arquivos; ausentes_na_main=22; diferentes=28 |
| R130 | `claude/resgate-e107-923-261230` | C | 2 arquivos; ausentes_na_main=2; diferentes=0 |
| R131 | `claude/resgate-e180-261230` | C | 23 arquivos; ausentes_na_main=5; diferentes=18 |
| R132 | `claude/resgate-e197-881` | C | 16 arquivos; ausentes_na_main=0; diferentes=11 |
| R133 | `claude/resgate-e197-902` | C | 6 arquivos; ausentes_na_main=1; diferentes=5 |
| R134 | `claude/resgate-integracoes-261227-1010` | C | 213 arquivos; ausentes_na_main=0; diferentes=83 |
| R135 | `claude/test-login-antirobo-e2e-251227-0030` | C | 2 arquivos; ausentes_na_main=0; diferentes=1 |
| R136 | `claude_05/eloquent-rubin-kkvwys` | C | 117 arquivos; ausentes_na_main=0; diferentes=55 |
| R137 | `copilot/chore-e898-guarda-executor-261230-2345` | C | 1 arquivos; ausentes_na_main=1; diferentes=0 |
| R138 | `copilot/feat-logins-paginacao-261230-0930` | C | 6 arquivos; ausentes_na_main=1; diferentes=5 |
| R139 | `copilot/fix-campanha-migration-com-volta-261229-2350` | C | 2 arquivos; ausentes_na_main=2; diferentes=0 |
| R140 | `copilot/fix-e107-clique-sinal-30122201` | C | 2 arquivos; ausentes_na_main=2; diferentes=0 |
| R141 | `copilot/fix-e180-ropa-30122202` | C | 23 arquivos; ausentes_na_main=5; diferentes=18 |
| R142 | `copilot/fix-e197-une-console-e-guarda-261230-0620` | C | 20 arquivos; ausentes_na_main=0; diferentes=3 |
| R143 | `copilot/fix-e881-console-limpo-261230-2350` | C | 17 arquivos; ausentes_na_main=0; diferentes=12 |
| R144 | `copilot/fix-volta-e156-31123119` | C | 1 arquivos; ausentes_na_main=1; diferentes=0 |
| R145 | `copilot/resgate-867-898-30122202` | C | 50 arquivos; ausentes_na_main=22; diferentes=28 |
| R146 | `copilot/voltas-vazadas-30122205` | C | 3 arquivos; ausentes_na_main=3; diferentes=0 |
| R147 | `dependabot/npm_and_yarn/desenvolvimento-71dfd943f0` | C | 2 arquivos; ausentes_na_main=0; diferentes=2 |
| R148 | `dependabot/npm_and_yarn/producao-minor-patch-5813fb4128` | C | 3 arquivos; ausentes_na_main=0; diferentes=3 |
| R149 | `contexto` | D | ramo sem base comum com a main |

**Resumo F2:** 149 ramos = A 19 (conteudo identico a main) / B 30 (so docs ou workflow) / C 99 (conteudo proprio a recuperar) / D 1 (sem base comum).
As 1822 refs historicas (`origin-arquivo/*`, `pr/*`, `autosave/*`) apontam para commits ja citados em F1/F2; nenhuma fica sem veredito porque nenhuma e o unico ponteiro para conteudo fora da main (conferido por `git branch -r --contains`). Cada uma tem tag `arquivo/...` enviada ao GitHub.

## F4 - trabalho no codigo que nao esta ligado a nada

Fontes varridas, uma por uma, no HEAD de `origin/main` (`e7aef6ac0`):

| Varredura | Comando | Achado |
|---|---|---|
| marca de pendencia em comentario | `grep -rnE "(//\|/\*\|\-\-)\s*(TODO\|FIXME\|WIP\|XXX\|HACK)" src supabase` | 2, ambos texto GERADO para o operador em `RLSDiscoveryView.tsx` (sugestao de payload que a tela copia) - nao e trabalho pendente |
| teste desligado | `grep -rnE "\.(skip\|todo)\(\|xit\(\|xdescribe\(" src --include=*.test.*` | 0 |
| arquivo de conflito/backup | `find . -name "*.orig" -o -name "*.rej" -o -name "*.bak"` | 0 |
| tela sem rota | `src/lib/viewRegistry.ts` x `commandPaletteData.ts` | toda view do registry tem entrada na paleta e rota |
| arquivo sem import (orfao) | caminhada de imports a partir de `main.tsx`/`App.tsx` em 932 arquivos `.ts/.tsx` | 597 alcancaveis, 15 sem import: 9 de teste/infra (`src/test/*`, `DecisionMakersGrid.test-d.ts`) e 5 de servidor MCP (`src/lib/mcp/*`, carregados pelo plugin do Vite, nao por import) - nenhum item |

O orfao real estava dentro da UI e foi **corrigido nesta entrega**:

| Item | Arquivo | Situacao antes | Prova de que estava morto | Correcao |
|---|---|---|---|---|
| F4-1 | `src/components/lux/lusha/notificacoes/PreferenciasDeNotificacoesDialog.tsx` (161 linhas, criado na #877 `0b34380f1`) | zero import; a tela `LushaIntelligenceView.tsx` mantinha o MESMO dialogo inline em 134 linhas | `grep -rn PreferenciasDeNotificacoesDialog src` so achava o proprio arquivo | a tela passou a usar o componente extraido e o bloco inline foi removido (136 linhas a menos); 2 testes novos falham sem o fix e passam com ele |

Obsoletos com prova (**nao ligar** - a tela tem o mesmo conteudo ou mais, inline):

| Item | Arquivo | Prova de que nao ha nada a mais | Decisao |
|---|---|---|---|
| F4-2 | `src/components/lux/lusha/historico/HistoricoDeBuscasCard.tsx` (355 linhas) | card e so apresentacao; a tela tem `historyQ/historyStatus/historyFrom/historyTo`, `avgDurationByDomain`, `exportHistoryCsv`, `clearHistory`, autoretentativa e "Data inicial/final" inline (linhas 417-530 e 1470-1600 de `LushaIntelligenceView.tsx`) | obsoleto; ja registrado como nao adotado na #877 |
| F4-3 | `src/components/lux/lusha/historico/useHistoricoDeBuscas.ts` (315 linhas) | mesmo estado da tela, com a mesma chave de `localStorage` (`oraculo:historyFilters:v1`), duplicada inline na linha 417 | obsoleto; ja registrado como nao adotado na #877 |
| F4-4 | `src/components/lux/lusha/CardNovaBusca.tsx` (774 linhas, do E112/A-111 `59f31f709`) | so repassa 60+ props; a tela tem o mesmo formulario, progresso, resultados e historico; a extracao do E112 ficou atras da main | obsoleto; extrator puro, sem regra propria |

Nenhum arquivo e apagado por este inventario: os 3 obsoletos ficam no repositorio, sob a tag do garimpo, ate decisao do dono.

## F5 - producao x codigo

Projeto `pttzwlbidamibjssqiqb` (Promo_Lux_V2), medido pelo catalogo, em modo leitura (`/database/query` com `read_only`):

| Medida | Numero | Leitura |
|---|---|---|
| migrations aplicadas em producao | 521 | |
| migrations no codigo (`origin/main`) | 523 | |
| no codigo e NAO aplicadas | 2 | `20261226120000` (#924) e `20261229190000` (#948) |
| aplicadas SEM arquivo no codigo | 0 | producao nao tem objeto que o repositorio desconhece |

Conclusao: a divergencia entre producao e codigo e de **2 migrations**, ambas ja na main e ambas com entrega aberta esperando marca. Nada de codigo esta orfao de banco.


## F3 — arquivos apagados da árvore (73)

| Item | Fonte | Origem | O que faz | Veredito | Evidência | Destino |
|---|---|---|---|---|---|---|
| G001 | F3 | `src/components/NavLink.tsx` | arquivo apagado da árvore | B | wrapper de react-router; `Link`/`NavLink` usados direto em `src/components/lux/layout/*` · apagado em `1419c60f1` (2026-12-05): fix: lixeira vazando em leitores, atalhos no Mac e locking da empresa  | nada a fazer |
| G002 | F3 | `src/components/auth/MFAEnroll.tsx` | arquivo apagado da árvore | B | substituído por `src/components/lux/auth/MfaEnrollmentGate.tsx` (na main) · apagado em `1419c60f1` (2026-12-05): fix: lixeira vazando em leitores, atalhos no Mac e locking da empresa  | nada a fazer |
| G003 | F3 | `src/components/lux/settings/HubSpotPanel.tsx` | arquivo apagado da árvore | B | HubSpot vive em `src/components/lux/CrmPanel.tsx` e `settings/conectores` (na main) · apagado em `f15ccc01a` (2026-12-06): fix(automacao): alerta de automacao concluida chegava a ninguem (#456) | nada a fazer |
| G004 | F3 | `src/components/ui/accordion.tsx` | arquivo apagado da árvore | B | removidos em `9737fa949` (#335) por nunca terem sido usados · apagado em `9737fa949` (2026-11-29): chore: remove os componentes de interface do modelo que nunca foram us | nada a fazer |
| G005 | F3 | `src/components/ui/aspect-ratio.tsx` | arquivo apagado da árvore | B | removidos em `9737fa949` (#335) por nunca terem sido usados · apagado em `9737fa949` (2026-11-29): chore: remove os componentes de interface do modelo que nunca foram us | nada a fazer |
| G006 | F3 | `src/components/ui/calendar.tsx` | arquivo apagado da árvore | B | removidos em `9737fa949` (#335) por nunca terem sido usados · apagado em `9737fa949` (2026-11-29): chore: remove os componentes de interface do modelo que nunca foram us | nada a fazer |
| G007 | F3 | `src/components/ui/carousel.tsx` | arquivo apagado da árvore | B | removidos em `9737fa949` (#335) por nunca terem sido usados · apagado em `9737fa949` (2026-11-29): chore: remove os componentes de interface do modelo que nunca foram us | nada a fazer |
| G008 | F3 | `src/components/ui/chart.tsx` | arquivo apagado da árvore | B | removidos em `9737fa949` (#335) por nunca terem sido usados · apagado em `9737fa949` (2026-11-29): chore: remove os componentes de interface do modelo que nunca foram us | nada a fazer |
| G009 | F3 | `src/components/ui/collapsible.tsx` | arquivo apagado da árvore | B | removidos em `9737fa949` (#335) por nunca terem sido usados · apagado em `9737fa949` (2026-11-29): chore: remove os componentes de interface do modelo que nunca foram us | nada a fazer |
| G010 | F3 | `src/components/ui/context-menu.tsx` | arquivo apagado da árvore | B | removidos em `9737fa949` (#335) por nunca terem sido usados · apagado em `9737fa949` (2026-11-29): chore: remove os componentes de interface do modelo que nunca foram us | nada a fazer |
| G011 | F3 | `src/components/ui/drawer.tsx` | arquivo apagado da árvore | B | removidos em `9737fa949` (#335) por nunca terem sido usados · apagado em `9737fa949` (2026-11-29): chore: remove os componentes de interface do modelo que nunca foram us | nada a fazer |
| G012 | F3 | `src/components/ui/form.tsx` | arquivo apagado da árvore | B | removidos em `9737fa949` (#335) por nunca terem sido usados · apagado em `9737fa949` (2026-11-29): chore: remove os componentes de interface do modelo que nunca foram us | nada a fazer |
| G013 | F3 | `src/components/ui/hover-card.tsx` | arquivo apagado da árvore | B | removidos em `9737fa949` (#335) por nunca terem sido usados · apagado em `9737fa949` (2026-11-29): chore: remove os componentes de interface do modelo que nunca foram us | nada a fazer |
| G014 | F3 | `src/components/ui/menubar.tsx` | arquivo apagado da árvore | B | removidos em `9737fa949` (#335) por nunca terem sido usados · apagado em `9737fa949` (2026-11-29): chore: remove os componentes de interface do modelo que nunca foram us | nada a fazer |
| G015 | F3 | `src/components/ui/navigation-menu.tsx` | arquivo apagado da árvore | B | removidos em `9737fa949` (#335) por nunca terem sido usados · apagado em `9737fa949` (2026-11-29): chore: remove os componentes de interface do modelo que nunca foram us | nada a fazer |
| G016 | F3 | `src/components/ui/pagination.tsx` | arquivo apagado da árvore | B | removidos em `9737fa949` (#335) por nunca terem sido usados · apagado em `9737fa949` (2026-11-29): chore: remove os componentes de interface do modelo que nunca foram us | nada a fazer |
| G017 | F3 | `src/components/ui/radio-group.tsx` | arquivo apagado da árvore | B | removidos em `9737fa949` (#335) por nunca terem sido usados · apagado em `9737fa949` (2026-11-29): chore: remove os componentes de interface do modelo que nunca foram us | nada a fazer |
| G018 | F3 | `src/components/ui/resizable.tsx` | arquivo apagado da árvore | B | removidos em `9737fa949` (#335) por nunca terem sido usados · apagado em `9737fa949` (2026-11-29): chore: remove os componentes de interface do modelo que nunca foram us | nada a fazer |
| G019 | F3 | `src/components/ui/sidebar.tsx` | arquivo apagado da árvore | B | removidos em `9737fa949` (#335) por nunca terem sido usados · apagado em `9737fa949` (2026-11-29): chore: remove os componentes de interface do modelo que nunca foram us | nada a fazer |
| G020 | F3 | `src/components/ui/toggle-group.tsx` | arquivo apagado da árvore | B | removidos em `9737fa949` (#335) por nunca terem sido usados · apagado em `9737fa949` (2026-11-29): chore: remove os componentes de interface do modelo que nunca foram us | nada a fazer |
| G021 | F3 | `src/components/ui/toggle-variants.ts` | arquivo apagado da árvore | B | removidos em `9737fa949` (#335) por nunca terem sido usados · apagado em `3580227a3` (2026-12-11): chore: remove toggle-variants.ts orfao (sem componente Toggle associad | nada a fazer |
| G022 | F3 | `src/components/ui/toggle.tsx` | arquivo apagado da árvore | B | removidos em `9737fa949` (#335) por nunca terem sido usados · apagado em `9737fa949` (2026-11-29): chore: remove os componentes de interface do modelo que nunca foram us | nada a fazer |
| G023 | F3 | `src/components/ui/use-form-field.ts` | arquivo apagado da árvore | B | removidos em `9737fa949` (#335) por nunca terem sido usados · apagado em `9737fa949` (2026-11-29): chore: remove os componentes de interface do modelo que nunca foram us | nada a fazer |
| G024 | F3 | `src/components/ui/use-sidebar.ts` | arquivo apagado da árvore | B | removidos em `9737fa949` (#335) por nunca terem sido usados · apagado em `9737fa949` (2026-11-29): chore: remove os componentes de interface do modelo que nunca foram us | nada a fazer |
| G025 | F3 | `src/components/ui/use-toast.ts` | arquivo apagado da árvore | B | removidos em `9737fa949` (#335) por nunca terem sido usados · apagado em `9737fa949` (2026-11-29): chore: remove os componentes de interface do modelo que nunca foram us | nada a fazer |
| G026 | F3 | `src/hooks/__tests__/oracleV2Helpers.test.ts` | arquivo apagado da árvore | B | teste do helper removido junto com ele · apagado em `f3749ef3d` (2026-12-22): fix: consolida great-gates (A-016) e o substituto do Bitrix numa branc | nada a fazer |
| G027 | F3 | `src/hooks/__tests__/useOraclePushBitrix.test.ts` | arquivo apagado da árvore | E | Bitrix retirado por ordem do dono (`f3749ef3d` #720) · apagado em `f3749ef3d` (2026-12-22): fix: consolida great-gates (A-016) e o substituto do Bitrix numa branc | nada a fazer |
| G028 | F3 | `src/hooks/oracleV2Helpers.ts` | arquivo apagado da árvore | B | Oráculo v2 reescrito em `src/hooks/useOracleV2.ts` (na main) · apagado em `f3749ef3d` (2026-12-22): fix: consolida great-gates (A-016) e o substituto do Bitrix numa branc | nada a fazer |
| G029 | F3 | `src/hooks/useFeatureFlag.ts` | arquivo apagado da árvore | B | flags lidas por `src/lib/flags.ts`/`useFeatureFlags`; órfão removido na E097 · apagado em `e194e2933` (2026-11-28): chore: remove useFeatureFlag.ts e LuxImage.tsx, orfaos de verdade (#32 | nada a fazer |
| G030 | F3 | `src/hooks/useOracleV2.pull.test.ts` | arquivo apagado da árvore | B | coberto por `src/hooks/__tests__/useOracleV2*.test.tsx` (na main) · apagado em `f3749ef3d` (2026-12-22): fix: consolida great-gates (A-016) e o substituto do Bitrix numa branc | nada a fazer |
| G031 | F3 | `src/integrations/lovable/index.ts` | arquivo apagado da árvore | B | cliente Supabase próprio em `src/integrations/supabase` · apagado em `bafde26ab` (2026-12-25): chore(front): remove login antigo da Lovable e sobras de tela sem uso  | nada a fazer |
| G032 | F3 | `src/lib/constants.ts` | arquivo apagado da árvore | B | constantes migradas para módulos de domínio; sem importador · apagado em `f6f114d61` (2026-12-16): chore(limpeza): remove codigo morto e a constante de disjuntor diverge | nada a fazer |
| G033 | F3 | `supabase/functions/_shared/__tests__/bitrix-client.test.ts` | arquivo apagado da árvore | E | teste do cliente Bitrix retirado · apagado em `f3749ef3d` (2026-12-22): fix: consolida great-gates (A-016) e o substituto do Bitrix numa branc | nada a fazer |
| G034 | F3 | `supabase/functions/_shared/__tests__/bitrix-pull.test.ts` | arquivo apagado da árvore | E | teste do pull Bitrix retirado · apagado em `f3749ef3d` (2026-12-22): fix: consolida great-gates (A-016) e o substituto do Bitrix numa branc | nada a fazer |
| G035 | F3 | `supabase/functions/_shared/bitrix-client.ts` | arquivo apagado da árvore | E | Bitrix retirado por ordem do dono · apagado em `f3749ef3d` (2026-12-22): fix: consolida great-gates (A-016) e o substituto do Bitrix numa branc | nada a fazer |
| G036 | F3 | `supabase/functions/_shared/bitrix-pull.ts` | arquivo apagado da árvore | E | Bitrix retirado por ordem do dono · apagado em `f3749ef3d` (2026-12-22): fix: consolida great-gates (A-016) e o substituto do Bitrix numa branc | nada a fazer |
| G037 | F3 | `supabase/functions/api-latency-alerts/index.ts` | arquivo apagado da árvore | B | papel absorvido por `latency-alerts` + rotina SQL `20261125104500_api_alert_p95_800ms.sql` · apagado em `144df6bef` (2026-11-25): chore(edge): descarta api-latency-alerts, function sem invocador (#208 | nada a fazer |
| G038 | F3 | `supabase/functions/audit-logs-prune/index.ts` | arquivo apagado da árvore | B | expurgo hoje é `pg_cron` em migration (retenção de auditoria) · apagado em `e1331fe5c` (2026-11-25): chore(edge): descarta audit-logs-prune, function sem chamador (#209) | nada a fazer |
| G039 | F3 | `supabase/functions/bitrix-pull/index.ts` | arquivo apagado da árvore | E | função Bitrix retirada · apagado em `f3749ef3d` (2026-12-22): fix: consolida great-gates (A-016) e o substituto do Bitrix numa branc | nada a fazer |
| G040 | F3 | `supabase/functions/gmaps-places-search/index.ts` | arquivo apagado da árvore | B | busca de lugares hoje via `gmaps-proxy`/`gmaps-scraper` (na main) · apagado em `a96b80998` (2026-12-24): chore(functions): aposenta a edge gmaps-places-search, sem chamador (# | nada a fazer |
| G041 | F3 | `supabase/functions/latency-alerts/index.ts` | arquivo apagado da árvore | B | alerta de p95 hoje é rotina SQL + painel `ApiLatencyPanel` · apagado em `7a7d1cc51` (2026-11-25): chore(alertas): consolida o alerta de latencia na funcao SQL e remove  | nada a fazer |
| G042 | F3 | `supabase/functions/migrate-helper/index.ts` | arquivo apagado da árvore | E | removida por vazar `service_role`; migrations vão pelo CLI/CI · apagado em `a0f07094e` (2026-11-26): fix(security): remove migrate-helper e o vazamento da chave mestra (et | nada a fazer |
| G043 | F3 | `supabase/functions/oracle-push-bitrix/index.ts` | arquivo apagado da árvore | E | função Bitrix retirada · apagado em `f3749ef3d` (2026-12-22): fix: consolida great-gates (A-016) e o substituto do Bitrix numa branc | nada a fazer |
| G044 | F3 | `supabase/migrations/20261207180000_gatilhos_duplicados_e_telemetria_restrita.sql` | arquivo apagado da árvore | B | apagada de propósito em `1d6c35723` (#462): repetia 3 `CREATE POLICY` (SQLSTATE 42710 no replay), apagava `trg_workflow_runs_notify` e não pegava o gatilho real `validate_company_rating_trg`; racional em `supabase/migrations/20261205162000_telemetria_leitura_restrita.sql:28-38` · apagado em `1d6c35723` (2026-12-08): fix(banco): gatilhos duplicados sem perder funcao unica + 4 migrations | nada a fazer |

## F6 - o que o plano em `docs/` mandou fazer e nao aparece na main

Fonte: `docs/plano-execucao-2026-12-25/etapas/*.md` (10 arquivos, 200 etapas E001..E200).
Metodo: etapa marcada como feita SO quando o assunto do commit/PR na main cita o numero. 44 das 200 atendem. As 156 restantes estao abaixo, com o titulo do proprio plano.
Veredito C = planejado e nao feito: trabalho a iniciar, nao trabalho perdido.

| Item | Etapa do plano | Veredito | Evidencia |
|---|---|---|---|
| E001 | Reconferir o HEAD da main e marcar os itens que outra pessoa já resolveu | C | sem commit citando E001 na main |
| E002 | Confirmar acessos: conector do GitHub, banco, painel do Supabase e Vercel | C | sem commit citando E002 na main |
| E003 | Ler no painel a configuração de login, tempo real e servidor MCP | C | sem commit citando E003 na main |
| E004 | Medir no banco os números que decidem as etapas condicionais | C | sem commit citando E004 na main |
| E005 | Conferir segredos só pelo nome, a chave de push da Vercel e o site antigo | C | sem commit citando E005 na main |
| E006 | Aprovar a publicação parada das funções e tirar do ar as aposentadas | C | sem commit citando E006 na main |
| E007 | Fechar a consulta administrativa por MCP só para admin da plataforma | C | sem commit citando E007 na main |
| E008 | Conciliar as funções que decidem o vínculo do membro | C | sem commit citando E008 na main |
| E009 | Barrar no CI função de vínculo diferente da versão oficial | C | sem commit citando E009 na main |
| E010 | Restringir 5 funções de plataforma e esconder as telas de quem não pode | C | sem commit citando E010 na main |
| E011 | Exigir segundo fator para as ações de administrador, com aviso na tela | C | sem commit citando E011 na main |
| E013 | Fazer as funções do servidor obedecerem à matriz de permissões | C | sem commit citando E013 na main |
| E014 | Aplicar a matriz de permissões nas tabelas de automação e raspagem | C | sem commit citando E014 na main |
| E015 | Respeitar a empresa ativa em Lusha, mensagens, e-mail em lote, agenda e push | C | sem commit citando E015 na main |
| E016 | Listar e revogar as funções privilegiadas que só o servidor usa | C | sem commit citando E016 na main |
| E017 | Criar a lista oficial de funções abertas e reprovar o que fugir dela | C | sem commit citando E017 na main |
| E018 | Revogar as funções que a revisão marcar como sem chamador | C | sem commit citando E018 na main |
| E019 | Retirar o caminho antigo de autenticação da API pública | C | sem commit citando E019 na main |
| E020 | Apagar do banco a função antiga de chave de API | C | sem commit citando E020 na main |
| E021 | Preencher a empresa dona nos registros recuperáveis | C | sem commit citando E021 na main |
| E022 | Proibir registro novo sem empresa dona, com exceções documentadas | C | sem commit citando E022 na main |
| E023 | Converter visões de diagnóstico para o privilégio de quem consulta | C | sem commit citando E023 na main |
| E024 | Permitir tempo real só em canais privados | C | sem commit citando E024 na main |
| E025 | Corrigir a restrição por IP para endereços IPv6 | C | sem commit citando E025 na main |
| E026 | Aplicar a restrição por IP por empresa e em todas as regras | C | sem commit citando E026 na main |
| E027 | Fechar o cadastro livre e manter a entrada por convite | C | sem commit citando E027 na main |
| E029 | Ligar a verificação antirrobô e o bloqueio de senha vazada | C | sem commit citando E029 na main |
| E030 | Ligar de verdade ou esconder o botão de login com Google | C | sem commit citando E030 na main |
| E031 | Transferir campanhas junto com a carteira e avisar antes de remover um membro | C | sem commit citando E031 na main |
| E032 | Aplicar a decisão sobre deixar o repositório privado | C | sem commit citando E032 na main |
| E033 | Verificar a onda 1 em produção: login por convite, transferência de carteira, 1  | C | sem commit citando E033 na main |
| E034 | Voltar a entregar no sino os avisos criados pelas automações | C | sem commit citando E034 na main |
| E035 | Ligar a transmissão ao vivo de notificações, negócios e automações | C | sem commit citando E035 na main |
| E036 | Igualar as regras da Lusha e o índice manual entre produção e migrations | C | sem commit citando E036 na main |
| E037 | Parar o alarme falso de rotina parada | C | sem commit citando E037 na main |
| E038 | Fazer a raspagem cancelada ficar cancelada e o reenvio reenviar | C | sem commit citando E038 na main |
| E040 | Fazer o motor de automação executar os passos que o editor grava | C | sem commit citando E040 na main |
| E042 | Fazer o passo de webhook das automações achar o destino cadastrado | C | sem commit citando E042 na main |
| E043 | Parar de enviar coordenada 0,0 nas buscas de automação | C | sem commit citando E043 na main |
| E044 | Tirar da contagem do assistente de IA as automações na lixeira | C | sem commit citando E044 na main |
| E050 | Proteger as exportações de planilha contra fórmula embutida | C | sem commit citando E050 na main |
| E052 | Desmarcar empresas enriquecidas sem dado e registrar as consultas de CNPJ | C | sem commit citando E052 na main |
| E053 | Gravar a empresa do usuário no histórico de busca de decisores | C | sem commit citando E053 na main |
| E055 | Provar a análise de ligação com uma ligação real e decidir o limite | C | sem commit citando E055 na main |
| E056 | Cadastrar a primeira meta e conferir ranking e previsão com venda real | C | sem commit citando E056 na main |
| E057 | Verificar a onda 2 em produção: sino, cancelar busca, painel, planilha exportada | C | sem commit citando E057 na main |
| E058 | Registrar o consumo da busca comum da Lusha | C | sem commit citando E058 na main |
| E059 | Aplicar o teto de crédito na busca comum da Lusha | C | sem commit citando E059 na main |
| E060 | Estender o teto de crédito ao LeadContact | C | sem commit citando E060 na main |
| E061 | Cadastrar o teto mensal e o preço por consulta de cada fornecedor | C | sem commit citando E061 na main |
| E062 | Contar por consulta, e não por raspagem, o limite do Google Maps | C | sem commit citando E062 na main |
| E063 | Aplicar um teto único do Google Maps em todos os caminhos pagos | C | sem commit citando E063 na main |
| E064 | Decidir a chave do Google Maps novo com o teto já em vigor | C | sem commit citando E064 na main |
| E065 | Reenviar e-mail recusado sem travar a fila nem duplicar envio | C | sem commit citando E065 na main |
| E066 | Medir o que a leitura da caixa de e-mail realmente exige | C | sem commit citando E066 na main |
| E067 | Separar a agenda e reduzir a permissão pedida ao conectar e-mail | C | sem commit citando E067 na main |
| E068 | Conectar a caixa corporativa que envia relatórios e campanhas | C | sem commit citando E068 na main |
| E069 | Provar o relatório agendado e desligar os agendamentos de teste | C | sem commit citando E069 na main |
| E070 | Registrar se funil e campanhas ficam no Lux ou em outro sistema | C | sem commit citando E070 na main |
| E071 | Enviar a primeira campanha para um grupo interno pequeno | C | sem commit citando E071 na main |
| E072 | Provar em produção a sondagem de caixa de e-mail e fechar o caminho | C | sem commit citando E072 na main |
| E073 | Checar o e-mail enriquecido e tirar contato inexistente da campanha | C | sem commit citando E073 na main |
| E074 | Disparar webhook para mudança feita por qualquer membro | C | sem commit citando E074 na main |
| E075 | Aplicar a decisão sobre webhooks de saída com uma entrega provada | C | sem commit citando E075 na main |
| E076 | Descartar da resposta da IA o que não foi pedido na extração de sites | C | sem commit citando E076 na main |
| E077 | Rodar o piloto de raspagem de sites e provar Instagram e avaliações | C | sem commit citando E077 na main |
| E078 | Ligar ou remover o botão de buscar contato no site da empresa | C | sem commit citando E078 na main |
| E079 | Retirar Bright Data, Apify e o simulador antigo da tela de conexões | C | sem commit citando E079 na main |
| E080 | Remover o simulador de produção se a conferência achar algum | C | sem commit citando E080 na main |
| E081 | Trocar o provedor de IA padrão e testar as 5 funções | C | sem commit citando E081 na main |
| E082 | Despublicar o site antigo da Lovable | C | sem commit citando E082 na main |
| E083 | Renovar os acessos vencidos de Lusha, LeadContact e LinkedIn | C | sem commit citando E083 na main |
| E084 | Tornar opcional o telefone que depende da sessão do LinkedIn | C | sem commit citando E084 na main |
| E085 | Provar ou remover a tela de consentimento para assistentes | C | sem commit citando E085 na main |
| E089 | Verificar a onda 3 em produção: consumo registrado, teto barrando, relatório rec | C | sem commit citando E089 na main |
| E100 | Mostrar a linha do tempo no cartão do contato | C | sem commit citando E100 na main |
| E107 | Transformar clique em campanha em sinal de interesse | C | sem commit citando E107 na main |
| E109 | Separar da tela da Lusha o histórico de buscas | C | sem commit citando E109 na main |
| E110 | Separar da tela da Lusha a fila automática, a revelação e a busca | C | sem commit citando E110 na main |
| E113 | Escrever as regras de negócio do dono | C | sem commit citando E113 na main |
| E114 | Verificar a onda 4 em produção: teclado, confirmação, importação de planilha, fu | C | sem commit citando E114 na main |
| E115 | Consertar a rotina diária que testa o isolamento entre clientes | C | sem commit citando E115 na main |
| E116 | Fazer o guarda diário olhar a produção e avisar quando rotina ou deploy falhar | C | sem commit citando E116 na main |
| E117 | Corrigir as rotinas agendadas que falham ou são canceladas | C | sem commit citando E117 na main |
| E118 | Criar o usuário de banco só de leitura para o CI | C | sem commit citando E118 na main |
| E119 | Restringir a credencial do banco à main e trocar os workflows | C | sem commit citando E119 na main |
| E120 | Apagar o segredo antigo, trocar a senha e corrigir os runbooks | C | sem commit citando E120 na main |
| E121 | Incluir no retrato as funções publicadas e a configuração de login | C | sem commit citando E121 na main |
| E122 | Comparar toda semana as funções publicadas com o repositório | C | sem commit citando E122 na main |
| E123 | Versionar a análise automática de vulnerabilidade | C | sem commit citando E123 na main |
| E124 | Reprovar permissão pública indevida e visão insegura na própria PR | C | sem commit citando E124 na main |
| E125 | Rodar o teste de isolamento em toda PR de banco | C | sem commit citando E125 na main |
| E126 | Tornar o teste de ponta a ponta obrigatório para o merge | C | sem commit citando E126 na main |
| E127 | Exigir a aprovação escolhida pelo dono para banco, CI e publicação | C | sem commit citando E127 na main |
| E128 | Travar a versão da automação de terceiro e desligar o workflow de teste | C | sem commit citando E128 na main |
| E131 | Tirar o endereço de produção das rotinas agendadas | C | sem commit citando E131 na main |
| E132 | Atribuir cada falha à rotina certa e avisar em todos os casos | C | sem commit citando E132 na main |
| E133 | Chamar as funções de fila só quando houver trabalho | C | sem commit citando E133 na main |
| E134 | Agendar o monitor de saúde sem consulta paga | C | sem commit citando E134 na main |
| E135 | Enviar alerta de operação pelo celular do administrador | C | sem commit citando E135 na main |
| E136 | Colocar um monitor externo olhando o site e a função de saúde | C | sem commit citando E136 na main |
| E137 | Ensaiar a recuperação do banco e escrever como remontar o ambiente | C | sem commit citando E137 na main |
| E138 | Verificar a onda 5 em produção: PR de teste barrada, rotina com falha avisada e  | C | sem commit citando E138 na main |
| E139 | Copiar os restos de empresas apagadas e registrar a prévia | C | sem commit citando E139 na main |
| E140 | Executar a limpeza dos restos de empresas apagadas | C | sem commit citando E140 na main |
| E141 | Agendar a limpeza dos registros técnicos que crescem sem prazo | C | sem commit citando E141 na main |
| E142 | Apagar funções e visões do banco sem uso | C | sem commit citando E142 na main |
| E143 | Validar a moeda dos negócios e fechar a lista de origens e categorias | C | sem commit citando E143 na main |
| E144 | Retirar índices repetidos e criar os que faltam | C | sem commit citando E144 na main |
| E145 | Reescrever as regras de acesso das 6 tabelas mais lidas e barrar o padrão lento | C | sem commit citando E145 na main |
| E146 | Reescrever as regras de acesso das demais tabelas | C | sem commit citando E146 na main |
| E147 | Atualizar os tipos do banco no código e comparar no CI | C | sem commit citando E147 na main |
| E148 | Descrever 3 tabelas e corrigir comentários com letras quebradas | C | sem commit citando E148 na main |
| E149 | Separar o tráfego de teste do uso real da API | C | sem commit citando E149 na main |
| E157 | Limitar o tamanho das 2 leituras de sites de terceiros | C | sem commit citando E157 na main |
| E158 | Medir a velocidade real sentida pelo usuário | C | sem commit citando E158 na main |
| E159 | Verificar a onda 6 em produção: corpo inválido, erro padronizado, limpeza agenda | C | sem commit citando E159 na main |
| E160 | Provar no banco a exclusão e a exportação LGPD | C | sem commit citando E160 na main |
| E161 | Testar ranking, metas e regras do funil no banco | C | sem commit citando E161 na main |
| E162 | Testar enfileiramento de Instagram e raspagem, alertas da fila e retentativa | C | sem commit citando E162 na main |
| E163 | Testar busca e revelação da Lusha com clique real | C | sem commit citando E163 na main |
| E165 | Religar 5 suítes de ponta a ponta paradas | C | sem commit citando E165 na main |
| E166 | Testar os fluxos principais com usuário logado | C | sem commit citando E166 na main |
| E167 | Testar enriquecimento de CNPJ, cookie da Lusha e perfil ideal | C | sem commit citando E167 na main |
| E168 | Testar rastreio de abertura, disparo de campanha e entrega de webhook | C | sem commit citando E168 na main |
| E169 | Testar API pública, lixeira e consulta administrativa | C | sem commit citando E169 na main |
| E170 | Rodar o isolamento com duas empresas reais de teste | C | sem commit citando E170 na main |
| E171 | Automatizar os 20 cenários de maior risco do plano de QA | C | sem commit citando E171 na main |
| E172 | Subir o piso de cobertura para o valor medido | C | sem commit citando E172 na main |
| E173 | Verificar a onda 7 em produção: todas as suítes novas no CI da main | C | sem commit citando E173 na main |
| E174 | Definir o que sai e o que fica na eliminação e cobrir as tabelas novas | C | sem commit citando E174 na main |
| E175 | Encerrar o login de quem teve a conta eliminada | C | sem commit citando E175 na main |
| E176 | Criar o canal público para pedido de acesso ou exclusão | C | sem commit citando E176 na main |
| E177 | Registrar cada exportação de planilha com dado pessoal | C | sem commit citando E177 na main |
| E178 | Limpar dado pessoal dos registros técnicos | C | sem commit citando E178 na main |
| E179 | Descartar tentativas de login no prazo escolhido | C | sem commit citando E179 na main |
| E180 | Atualizar registro de operações, impacto e fichas de operadores | C | sem commit citando E180 na main |
| E182 | Registrar contratos de dados e a retenção do backup | C | sem commit citando E182 na main |
| E183 | Publicar os termos de uso se o dono decidir abrir a terceiros | C | sem commit citando E183 na main |
| E184 | Desenhar o contrato de envio de empresas ao Singu | C | sem commit citando E184 na main |
| E185 | Criar no Singu a entrada autenticada de empresas do Lux | C | sem commit citando E185 na main |
| E186 | Preparar no Lux o envio em lote e a tela de conferência | C | sem commit citando E186 na main |
| E187 | Provar o envio ao Singu com 5 empresas escolhidas pelo dono | C | sem commit citando E187 na main |
| E188 | Tirar rótulos do Bitrix das telas e campos das funções | C | sem commit citando E188 na main |
| E189 | Apagar as colunas vazias do Bitrix | C | sem commit citando E189 na main |
| E190 | Verificar a onda 8 em produção: pedido de exclusão, exportação registrada e envi | C | sem commit citando E190 na main |
| E191 | Corrigir as instruções dos agentes e o guia de serviços externos | C | sem commit citando E191 na main |
| E192 | Corrigir README, estado atual e dicionário de dados | C | sem commit citando E192 na main |
| E193 | Corrigir guias de migration, automação local e registro de mudanças | C | sem commit citando E193 na main |
| E194 | Corrigir ADRs e marcar relatórios superados ou simulados | C | sem commit citando E194 na main |
| E195 | Refazer a matriz de maturidade e registrar o que ficou para depois | C | sem commit citando E195 na main |
| E196 | Regerar os inventários e completar o manual das funções | C | sem commit citando E196 na main |
| E197 | Remover do navegador as mensagens técnicas em produção | C | sem commit citando E197 na main |
| E198 | Planejar o teste de invasão e o prazo de revisão de código | C | sem commit citando E198 na main |
| E199 | Conferir de novo só os itens tocados | C | sem commit citando E199 na main |
| E200 | Reconciliar o inventário e entregar o relatório final de cobertura | C | sem commit citando E200 na main |
