# Cruzamento — manual do Ecossistema × código do Promo Lux V2 (17/12/2026)

Fontes cruzadas:

- **Manual do Ecossistema** — `adm01-debug/promo-ecossistema-docs`, versão **1.4 de 07/12/2026**
  (commit `58dd6f6`), clonado nesta sessão: `ECOSSISTEMA/LEIA-PRIMEIRO-AGENTES-IA.md`,
  `ECOSSISTEMA/indice-maquina.json`, `ECOSSISTEMA/sistemas/Promo_Lux_V2.md` (dossiê de **06/12/2026 16:18**).
- **Código do Lux** — `adm01-debug/Promo_Lux_V2`, branch `claude/great-gates-bteubh` (base da `main`).
- **Banco de produção** — snapshot gerado `origin/contexto:docs/contexto/supabase/` de **17/12/2026 04:57 UTC**
  (`pttzwlbidamibjssqiqb`). Nenhuma consulta direta foi feita: não há MCP de SQL para este projeto nesta sessão.

O dossiê do Lux é de 06/12 e o manual de 07/12. O repositório andou 11 dias desde então, então boa parte das
divergências abaixo é **manual desatualizado**, não defeito do código. Onde é defeito, está marcado.

---

## 1. O que o manual erra sobre o Lux (manual desatualizado)

| # | O manual diz | A realidade hoje | Evidência |
|---|---|---|---|
| C-01 | "**Não há nenhuma integração com SINGU nem com o Promo Champions**" (dossiê §2) | **Existe e está rodando em produção.** O Lux espelha Singu_V2 (fornecedores, transportadoras e contatos) e Departamento Pessoal V3 (colaboradores) por rotina de 6 em 6 horas | `supabase/functions/sync-espelho/index.ts:55,63`; cron `sync-espelho-6h` (`17 */6 * * *`, ativo) e tabelas `mirror_suppliers` (3,6 MB), `mirror_contacts` (1,7 MB), `mirror_carriers` (655 KB), `mirror_employees` (131 KB), `mirror_origins` no snapshot de 17/12 |
| C-02 | Lux tem 24 itens de menu (dossiê §3.2) | **29 itens.** Novos desde 06/12: "Fornecedores e Transportadoras", "Plataforma (Admin)", "Empresas (Admin)", "Enriquecimento por CNPJ", "Central de Ajuda". "Monitoramento" virou "Monitoramento Técnico" | `src/components/lux/layout/nav-items.ts` |
| C-03 | Porte: 544 arquivos TS/TSX, 70,7 mil linhas, 59–63 edges, 96 tabelas com RLS, ~281 migrations, 30–48 crons | **823 arquivos, 124,4 mil linhas, 78 pastas de edge function, 479 arquivos de migration.** Em produção: **148 tabelas, 304 funções, 377 políticas, 597 índices, 56 crons, 441 migrations aplicadas** | contagem no repo; `origin/contexto:docs/contexto/supabase/README.md` |
| C-04 | "criar/editar stakeholder não existe no front (0 insert/update em `src/`)" | **Existe.** Há diálogo de criação/edição gravando em `stakeholders` | `src/components/lux/stakeholders/StakeholderEditDialog.tsx:144,159` |
| C-05 | `conversation-intel` lê `deals.company_name` inexistente → 404 | **Corrigido.** O nome vem de `companies` por `company_id`, com comentário explicando | `supabase/functions/conversation-intel/index.ts:105` |

**Consequência prática:** o `indice-maquina.json` do manual descreve o Lux como ilha com `dono_de: []`. Isso
continua certo quanto a **ser dono** de dado, mas errado quanto a **ler** das origens. Quem planejar a onda
de integração a partir do manual vai propor construir um vínculo que já existe (é exatamente a armadilha que o
próprio manual chama de "reaproveitar, não construir duas vezes", DD-88 / FA-14).

---

## 2. O que o código erra sobre si mesmo (defeito de documentação do Lux)

| # | O que o doc do repo diz | A realidade | Evidência |
|---|---|---|---|
| C-06 | `docs/estado/06-fontes-de-entidades.md`: "**zero** referências no código. Hoje os dois sistemas e o LUX são ilhas: o LUX não lê nenhuma dessas fontes. É um vínculo a construir" | O vínculo foi construído no dia seguinte à decisão (07/12) e está em produção | `sync-espelho/index.ts`; migration `20261207260000_espelho_contatos_da_origem.sql:45-46` |
| C-07 | `README.md` fala em 12 tabelas; `docs/ESTADO_ATUAL.md` §2 mede 96 tabelas, 59 edges, 220 migrations, 1.313 testes | Produção: 148 tabelas, 441 migrations. Testes: **2.784 em 364 arquivos** | snapshot de 17/12; `npm run test` nesta sessão |

C-06 foi corrigido nesta mesma entrega. C-07 (README e `ESTADO_ATUAL.md`) continua aberto e é mais do que
número: `ESTADO_ATUAL.md` é citado pelo `AGENTS.md` como "índice executivo" e serve de base para outros agentes.

---

## 3. Obrigações do manual que o Lux ainda NÃO cumpre (defeito de verdade)

| # | Obrigação | Estado hoje | Evidência |
|---|---|---|---|
| C-08 | **DD-46 — "o Lux acha empresas e alimenta o Singu"**: o que o Lux produz deve entrar no Singu como empresa `NAO_ATIVADO` marcada como ICP e cair no rodízio de carteira (plano LX-01) | **Não existe.** O espelho é de mão única, só leitura (Singu → Lux). Não há nenhuma escrita do Lux para o Singu: a única saída de lead no código continua sendo Oráculo → **Bitrix24** | varredura de escrita em `supabase/functions/` para o Singu: nenhuma; `supabase/functions/oracle-push-bitrix/`, `bitrix-pull/` existem |
| C-09 | **DD-02 / DD-90 — o Bitrix24 sai ao fim da implantação e vira arquivo só de leitura** | O Lux ainda **escreve** no Bitrix (SPA 1328 "Stakeholders") e ainda **lê** dele | `supabase/functions/oracle-push-bitrix/`, `supabase/functions/bitrix-pull/` |
| C-10 | **Fronteira de papel** — pedido e cadência são do Champions; envio é do ZAPP; cadastro de cliente é do Singu | O Lux mantém "Pipeline (Deals)" próprio, "Campanhas" de e-mail outbound próprias e agora uma tela "Fornecedores e Transportadoras" | `nav-items.ts:102-103`; `src/components/lux/EspelhoView.tsx` |
| C-11 | **RN-27 — o vendedor não entra no Lux**; só coordenação e inteligência comercial | O app tem papel `sdr` com acesso amplo; não há trava que distinga "vendedor" de "inteligência comercial" | papéis em `has_org_role`; menu sem recorte por esse critério |

C-10 merece leitura de negócio, não técnica: a tela nova de fornecedores é **só leitura** e por isso não cria
segunda verdade (respeita DD-03). O conflito real continua sendo Deals e Campanhas, que o manual já aponta.

C-08 é o buraco que mais custa: o Lux produz base de ICP há semanas e **nada disso chega ao Singu**, que é
quem entrega a empresa ao vendedor. Enquanto isso não existir, o trabalho do Lux termina no Bitrix — o sistema
que o dono decidiu aposentar.

---

## 4. O que o cruzamento confirma (sem divergência)

- Projeto Supabase oficial bate nas três fontes: `pttzwlbidamibjssqiqb` (manual, `AGENTS.md`, `config.toml:1`).
- Produção é a Vercel (`promo-lux-v2.vercel.app`); o bundle Lovable é legado morto.
- Papel do Lux (captação de ICP, não vende) e departamento dono (Comercial — Inteligência de Dados) batem.
- "Nenhum sistema em produção / tabela vazia não é falha" (manual §1 item 9) é coerente com o que a auditoria
  do Lux mede: 61% das tabelas vazias.

---

## 5. Onde registrar cada correção

- **C-01 a C-05** são do manual: a correção é PR em `adm01-debug/promo-ecossistema-docs`, editando
  `_fonte/capitulos/` e rodando `_fonte/scripts/montar-v1.4.sh` + `gera_indice.py`. **Nunca editar o publicado.**
  Não foi aberta nesta sessão: o repositório é de outro sistema e o dono não pediu.
- **C-06** corrigido nesta entrega. **C-07** fica para a próxima.
- **C-08 a C-11** são decisão de negócio/arquitetura: pela regra do `AGENTS.md`, chamam o dono.
