# Fontes de dados de entidades (definidas pelo dono em 2026-12-07)

O LUX não é dono de nenhuma destas entidades. Cada uma mora em **um** sistema e
o LUX lê de lá. Não criar tabela equivalente aqui, não duplicar cadastro e não
escrever no banco de origem sem decisão explícita do dono.

**Modelo:** sincronização entre sistemas — a origem manda, o LUX espelha por
rotina (detalhe na seção "Modelo de sincronização", abaixo). Evita duas verdades
sobre o mesmo fornecedor.

| Entidade                                     | Sistema dono            | Projeto Supabase       | Repositório                           |
| -------------------------------------------- | ----------------------- | ---------------------- | ------------------------------------- |
| Clientes — empresas e contatos               | Singu_V2                | `pgxfvjmuubtbowutlide` | `adm01-debug/Singu_V2`                |
| Fornecedores — empresas e contatos           | Singu_V2                | `pgxfvjmuubtbowutlide` | `adm01-debug/Singu_V2`                |
| Transportadoras — empresas e contatos        | Singu_V2                | `pgxfvjmuubtbowutlide` | `adm01-debug/Singu_V2`                |
| Colaboradores da Promo Brindes e seus cargos | Departamento Pessoal V3 | `frjbfeamybqsejlvmqbl` | `adm01-debug/Departamento_Pessoal_V3` |
| Produtos e como podem ser personalizados     | Promo_Gifts_V4          | `doufsxqlfjyuvxuezpln` | `adm01-debug/Promo_Gifts_V4`          |

Estado medido em **2026-12-17** (a frase anterior, "zero referências / vínculo a
construir", era de 2026-12-07 e ficou defasada no dia seguinte): o vínculo
**existe e roda em produção**. `supabase/functions/sync-espelho/index.ts:55,63`
aponta para `pgxfvjmuubtbowutlide` (Singu_V2) e `frjbfeamybqsejlvmqbl`
(Departamento Pessoal V3); o cron `sync-espelho-6h` (`17 */6 * * *`) está ativo e
as cópias têm dado: `mirror_suppliers` 3,6 MB, `mirror_contacts` 1,7 MB,
`mirror_carriers` 655 KB, `mirror_employees` 131 KB (snapshot de
`origin/contexto:docs/contexto/supabase/` de 2026-12-17 04:57 UTC).
O que **continua sem existir** é o caminho de volta: nenhuma escrita do LUX para
o Singu — ver DD-46 e `docs/auditoria-planejado/13-cruzamento-ecossistema-2026-12-17.md` §3.
Produtos (`Promo_Gifts_V4`) seguem sem nenhuma referência: esse sim é vínculo a construir.

> Cuidado com a busca ingênua: `grep -i singu` devolve 37 linhas em `src/` — todas
> de "**singu**lar" em `orgErrorHandler.ts` e num teste. O limite de palavra
> (`\bsingu\b`) é obrigatório aqui, senão a "prova" de ausência sai invertida.

---

## Envio do Lux para o Singu (E184, 2026-12-27)

O fluxo descrito acima é **mão única de leitura**. Não existe escrita do Lux para o Singu, e por
isso uma empresa qualificada no Lux não entra no rodízio de carteira do Singu.

O contrato de envio está desenhado e versionado em
[`docs/INTEGRACAO-SINGU-CONTRATO-ENVIO.md`](../INTEGRACAO-SINGU-CONTRATO-ENVIO.md): campos do lote,
chave de deduplicação (CNPJ, depois domínio), situação `NAO_ATIVADO`, marca de ICP e formato do
retorno com o id do Singu. A implementação é a **E185**; nada foi escrito no Singu ainda.

## Singu_V2 — o modelo não é uma flag, são quatro tabelas

A leitura fácil ("empresa com `is_customer` / `is_supplier` / `is_carrier`")
está incompleta: essas três colunas existem em `public.companies`, mas o dado de
tipo mora em tabelas próprias, ligadas **1:1 por `company_id`**.

```
public.companies            -- a empresa (CNPJ, razão social, endereço…)
├── public.suppliers        -- 1:1. company_id UNIQUE. qualificação, produtos, prazo
├── public.carriers         -- 1:1. company_id. transporte, frete, homologação
└── (cliente)               -- companies.is_customer = true, sem tabela própria

public.contacts             -- a pessoa. company_id NULLABLE, FK -> companies.id
├── public.contact_emails       -- múltiplos canais
├── public.contact_phones
└── public.contact_social_media

public.company_emails / public.company_phones   -- canais da empresa
```

Pontos que quebram uma integração feita no impulso:

1. **`contacts.company_id` é nulo-ável.** Contato sem empresa existe e é
   legítimo. Qualquer join interno descarta esses registros — use LEFT JOIN.
2. **O comentário da própria tabela avisa**: e-mail/telefone legados em
   `contacts` e `companies` **não equivalem** às tabelas `contact_emails`,
   `contact_phones`, `company_emails`, `company_phones`. Para múltiplos canais,
   ler as tabelas próprias.
3. **`suppliers` e `carriers` têm `company_id NOT NULL`**, então fornecedor ou
   transportadora sempre tem empresa — o inverso de `contacts`.
4. **Homologação e score são cache de trigger**: `homologado`,
   `data_homologacao`, `score_geral` são mantidos por trigger a partir de
   `supplier_scores` / `carrier_scores`. Ler o cache para exibição; ler a tabela
   de score para explicar o número.
5. `contacts.full_name` é **coluna gerada** (`first_name || ' ' || last_name`).
   Não escrever nela; não usar como identidade (homônimos existem).

## Departamento Pessoal V3 — colaborador e cargo

```
public.colaboradores
  id, nome, matricula, cpf, cargo, departamento, status,
  data_admissao, data_demissao, email, telefone, gestor_id -> colaboradores.id
  status IN ('ativo','ferias','afastado','desligado','admissao')
public.cargos
  id, empresa_id, nome, descricao, cbo, nivel, salario_base, salario_teto
```

Pontos de atenção:

1. **`colaboradores.cargo` é texto e `cargo_id` também existe** em versões da
   tabela (migration `20260516150858`). Consulte os dois e prefira `cargo_id`
   quando preenchido — o texto pode divergir do cadastro de `cargos`.
2. **Desligado não é excluído.** Filtre por `status` / `data_demissao`; contar
   linha da tabela como "colaborador atual" infla o quadro.
3. **Dado pessoal e sensível** (CPF, salário, dados bancários, dependentes).
   Só o que a tela precisa, nunca em log nem em resposta de API pública.

---

## Promo_Gifts_V4 — produtos e personalização

O LUX **não tem nenhuma tabela de produto**: medido em produção, não existe
`products`, `produtos`, `catalogo*` nem `brinde*` no schema. E o `docs/` nunca
tratou catálogo — toda ocorrência de "produto" ali é "produto de software"
(decisão de produto, produto quebrado). Ou seja: o catálogo não é trabalho
perdido de outro agente, é uma entidade que simplesmente não mora no LUX.

Onde mora (medido por REST em 2026-12-07):

```
public.products                      -- o item
public.product_variants              -- variações (cor, tamanho)
public.product_groups / _members     -- agrupamento de itens equivalentes
public.product_components / _locations  -- composição e local de gravação
public.product_group_location_techniques, product_component_location_techniques
                                     -- qual técnica cabe em qual local
public.techniques                    -- a técnica de personalização
public.personalization_simulations   -- simulação de personalização
public.collections, collection_products, product_seo, product_images, …
```

Pontos de atenção:

1. **"Técnica" é o conceito central da personalização.** Um produto não "tem
   estampa": ele tem componentes, cada componente tem locais, e cada local
   aceita certas técnicas. Modelar isso como um campo de texto no LUX perde
   toda a lógica de preço e viabilidade.
2. **`products` não está aberto para leitura anônima** (a REST responde
   `42501 permission denied` para a chave publicável). Não é falha: catálogo com
   preço de fornecedor não é dado público. A leitura exige papel autorizado ou
   chave secreta no servidor — nunca no front.
3. **Não copiar preço para dentro do LUX.** Preço tem tabela de histórico e de
   frescor no Gifts; uma cópia no LUX envelhece em silêncio e cria a segunda
   verdade que o sync existe para evitar. Espelhar identidade e atributos;
   preço continua consultado na origem.

## Modelo de sincronização — decisão do dono em 2026-12-07

A origem é **a fonte única**; o LUX é **espelho**. Não é leitura sob demanda
(o LUX chamando o Singu a cada tela): é uma rotina que copia a origem para o
LUX e depois o LUX lê só a própria cópia.

```
Singu_V2 / DP_V3  ──(rotina de sync)──▶  LUX (cópia local)  ──▶  telas e edges
     ▲ fonte única                            espelho                consumidor
     │
     └── nunca recebe escrita do LUX
```

Por que espelho e não leitura direta:

1. **Duas verdades sobre o mesmo fornecedor é o defeito a evitar.** Se o LUX
   editasse o cadastro local e o Singu o seu, o mesmo fornecedor teria dois
   preços, dois telefones, dois homologadores. Com espelho, só a origem decide —
   o LUX nunca escreve na origem nem aceita edição de cadastro na cópia.
2. **A tela não depende de dois bancos no ar.** Uma queda do Singu não derruba
   a lista de fornecedores no LUX; ela fica congelada no último sync.
3. **Toda sincronização é auditável.** Cada execução deixa marca de "quando
   sincronizou", e um atraso é visível — sem isso, a resposta errada de hoje é
   indistinguível da correta de ontem.

Regras que o espelho obedece:

- **A cópia é somente-leitura para o usuário.** Nenhum formulário do LUX edita
  empresa, contato ou colaborador espelhado; a tela mostra a origem e o horário
  do último sync. Editar cadastro continua sendo tarefa do sistema dono.
- **A cópia carrega a origem e a versão.** Toda linha espelhada guarda o id na
  origem, o `updated_at` de origem e o horário em que foi copiada. Sem isso não
  há como saber se a cópia está velha nem reconciliar exclusão.
- **Exclusão na origem não é exclusão cega no espelho.** Marca-se como removido
  na origem e o espelho reflete o estado — em vez de apagar a linha e derrubar
  o histórico de negócio que apontava para ela.
- **Sync não apaga o que a origem não devolveu por falha.** Se a rotina falhar
  no meio, a última sincronização válida permanece; nunca "zerar e repovoar".

## Como o espelho está implementado (2026-12-07, estado conferido em 2026-01-02)

O desenho acima saiu do papel. O que existe hoje, medido:

| Peça                 | Onde                                                                | Estado                                                                                           |
| -------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Tabelas do espelho   | `supabase/migrations/20261207260000_espelho_contatos_da_origem.sql` | **Aplicada** em produção (versão `20261207260000` no ledger `supabase_migrations.schema_migrations`, conferida em 2026-01-02; as 5 tabelas `mirror_*` existem em `public`) |
| Rotina de cópia      | `supabase/functions/sync-espelho/index.ts`                          | Escrita, `deno check` e `eslint` limpos, lint do repo OK, 6 testes verdes                        |
| Registro da function | `supabase/config.toml` (`[functions.sync-espelho]`)                 | `verify_jwt = false`, com o gate no código (cron key ou admin)                                   |

Tabelas: `mirror_origins` (estado do sync), `mirror_suppliers`,
`mirror_carriers`, `mirror_contacts` e `mirror_employees`. Cada linha guarda
`origin_key`, `external_id`, `origin_updated_at` e `synced_at`: é o que
permite a tela dizer "sincronizado às X" e a reconciliação detectar cópia
velha. `removed_at` reflete a exclusão na origem sem apagar nada.

### Qual dado entra (e qual fica fora)

Medição do Singu em 2026-12-07, que é o que define o recorte:

| Entidade           | Linhas na origem | Entra no LUX?                        |
| ------------------ | ---------------- | ------------------------------------ |
| clientes ativos    | 54.546           | **Não**                              |
| fornecedores       | 754              | Sim                                  |
| transportadoras    | 114              | Sim                                  |
| contatos (total)   | 4.755            | Só os de fornecedor e transportadora |
| colaboradores (DP) | 16               | Sim, sem CPF e sem salário           |

Cliente **não** entra porque o LUX é prospecção: copiar quem já compra
transformaria a base de prospecção em segundo CRM e encheria a tela de
empresas que já são clientes. Contato de cliente também não: dado pessoal só
é copiado com finalidade. Produto e personalização ficam no Promo_Gifts_V4,
e **nenhum preço é copiado** para o LUX.

### O que ainda falta

**Reconferido em 2026-12-13, contra a produção.** Os três primeiros itens estão
fechados:

1. ✅ **Migration aplicada.** As cinco tabelas `mirror_*` existem em produção
   (`mirror_carriers`, `mirror_contacts`, `mirror_employees`, `mirror_origins`,
   `mirror_suppliers`) e a RLS restrita a administrador entrou em
   `20261212050000_espelho_leitura_so_admin.sql`.
2. ✅ **Secrets cadastrados** — `SINGU_SECRET_KEY` e `DP_SECRET_KEY` estão entre
   os 16 secrets do projeto (conferido por **nome**, sem ler valor). Sem eles a
   rotina se recusa a rodar (falha alto, em vez de copiar zero linha e fingir
   que a origem está vazia).
3. ✅ **Job agendado e rodando** — `supabase/migrations/20261207270000_cron_sync_espelho.sql`
   criou `sync-espelho-6h` (`17 */6 * * *`), que só se agenda quando as quatro
   peças existem (`pg_cron`, schema `vault`, tabelas `mirror_*`, secret
   `CRON_SERVICE_KEY`). Em produção: `cron.job_run_details` mostra a execução de
   **2026-12-13 06:17 com `succeeded`**. A chave é resolvida em tempo de execução
   em `vault.decrypted_secrets`, nunca gravada no comando.
4. ✅ **Tela** — em produção. View `espelho` (merge #459, `main` `58281c1b0`):
   abas de fornecedor, transportadora e contato, busca e o horário da última
   sincronização por origem. Somente leitura e restrita a administrador. Enquanto
   a migration não estiver aplicada, a tela mostra "espelho ainda não criado" em
   vez de lista vazia — comportamento coberto por
   `src/hooks/__tests__/useEspelhoEntidades.test.ts`.

**Achado aberto em 2026-12-13 (bug silencioso, corrigido no código):** o job
aparecia `succeeded` no pg_cron, mas o HTTP devolvia **502** e
`mirror_suppliers`/`mirror_carriers` seguiam com **0 linhas**. A causa estava no
estado gravado pela própria função, em `mirror_origins.last_message`:

> `suppliers [0-499]: HTTP 400 {"code":"42703","hint":"Perhaps you meant to
> reference the column \"suppliers.spa_data\".","message":"column
> suppliers.raw_data does not exist"}`

O Singu não tem `suppliers.raw_data` (o JSON deles é `spa_data`). O código na
`main` já pede `spa_data` (`sync-espelho/index.ts:23-25`, comentário de método) —
o que estava em produção era a versão anterior, presa no gate de aprovação do
ambiente `Production`. O deploy foi aprovado em 2026-12-13 (`main` `936c3cd88`).
Lição: `cron.job_run_details` verde **não** prova que a integração funcionou —
o corpo de resposta do `net.http_post` e o estado em `mirror_origins` é que
provam.


## Como acessar cada origem hoje (medido em 2026-12-07)

Não é irrelevante: o caminho de conexão muda a arquitetura do sync.

| Origem                  | Caminho que funciona                                                                              | Observação                                                                                                                                        |
| ----------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Singu_V2                | **REST** `https://pgxfvjmuubtbowutlide.supabase.co` com a chave secreta do arquivo de credenciais | `db.*.supabase.co` resolve **só IPv6** e o ambiente não tem rota IPv6; o pooler responde `tenant/user not found`. REST/HTTPS funciona.            |
| Promo_Gifts_V4          | **REST** `https://doufsxqlfjyuvxuezpln.supabase.co`                                               | Chave publicável do arquivo **não** serve para `products` (responde `42501`). Precisa da chave secreta, e a leitura tem de acontecer no servidor. |
| Departamento Pessoal V3 | a confirmar                                                                                       | Ainda não testado por este caminho.                                                                                                               |

Consequência prática: o sync é uma **edge/serviço no servidor chamando REST**
com a chave secreta, não uma conexão `psql` nem uma chamada do navegador. A
chave secreta nunca vai para o front nem para o repositório.
