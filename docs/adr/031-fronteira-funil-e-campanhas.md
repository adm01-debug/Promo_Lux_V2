# ADR-031 - Fronteira do funil e das campanhas: Lux ate a empresa qualificada

- **Status:** aceito
- **Data:** 2026-12-27
- **Decisao:** D04 do plano de execucao 2026-12-25 (opcao A)
- **Etapa:** E070 (rastreio C-10)

## Contexto

O Lux cresceu com duas tarefas que o manual do ecossistema entrega a outros
sistemas:

| Tarefa | Onde estava | Dono pelo manual |
| --- | --- | --- |
| Pedido e cadencia de venda | Lux (`deals`, `campaigns`) | Champions |
| Envio de mensagem | Lux (`campaigns`) | Zapp |
| Cadastro de cliente | Lux (`companies`) | Singu |

Sem uma fronteira escrita, cada sistema disputa a mesma tarefa e o mesmo dado
passa a ter dois donos. Com a substituicao do Bitrix24 pelo funil interno
(`_shared/crm-funil.ts`, `oracle-push-crm`), a duvida ficou visivel: o Lux agora
tem CRM de verdade, entao vai ate onde?

## Medicao que sustenta a decisao

Consultado o banco de producao em 2026-12-27:

| Objeto | Linhas | Leitura |
| --- | --- | --- |
| `deals` | 6 | funil vivo, pouco volume |
| `deal_stages` | 12 | esteira configurada |
| `deal_activities` | 0 | trilha nunca alimentada |
| `stakeholders` | 8 | decisores enriquecidos |
| `campaigns` | 3 | tres campanhas criadas |
| `campaign_recipients` | 0 | nenhuma campanha jamais enviou |
| `campaign_messages` | 0 | nada saiu |
| `email_accounts` | 0 | nao ha caixa conectada |

As tres campanhas (`Black Friday Brindes 2025`, `Cold outreach - Logistica
Sul`, `Reativacao leads frios 2024`) existem so como registro. Nenhuma
mensagem saiu porque nenhuma conta de e-mail foi conectada - que e a etapa
E068.

## Decisao

**O Lux para na empresa qualificada.** Abaixo disso o Lux e dono; acima disso o
dono e outro sistema.

1. **Lux e dono de:** coleta, enriquecimento, pontuacao IPC, empresa
   (`companies`), decisor (`stakeholders`), funil de qualificacao
   (`deals`/`deal_stages`) e das **campanhas que rodam dentro do Lux**.
2. **Lux entrega para o Singu:** a empresa qualificada, pelo contrato do
   ADR/etapa E184. O cadastro oficial do cliente passa a ser do Singu.
3. **Lux nao faz:** pedido de venda e cadencia pos-venda (Champions) nem
   envio de mensagem pelo canal do Zapp. Quando a mensagem precisa sair pelo
   Zapp, o Lux aciona o Zapp em vez de mandar direto.
4. **Campanhas ficam no Lux por ora** - e o unico dono hoje, e o fluxo de envio
   (`campaign-enqueue-recipients` -> `campaign-dispatch` -> `email_accounts`)
   esta construido aqui. A decisao sobre migrar o envio para o Zapp fica com as
   etapas E067/E068, depois de uma caixa estar conectada e a primeira campanha
   ter saido (E071). Nada e apagado antes disso.

Nada e escondido nem apagado nesta etapa: as telas `deals` e `campaigns`
continuam no menu (`src/components/lux/layout/nav-items.ts:103,108`) porque as
duas ainda tem dono aqui. Quando a campanha migrar para o Zapp, a tela sai por
configuracao (`nav-items`), **sem** apagar tabela nem dado.

## Consequencias

- O envio ao Singu (E184/E185) passa a ter fronteira clara: o Lux manda a
  empresa, nao o pedido.
- `oracle-push-crm` grava em `deals`, e nao em CRM externo - ja implementado.
- Nenhuma funcionalidade nova deve nascer dependendo do Bitrix24.
- Se o dono decidir depois levar campanhas para o Zapp, o caminho e a tela de
  configuracao, nao a exclusao de dados.

## Alternativas descartadas

- **(B) manter tudo no Lux** - repete o que o manual entrega ao Champions e ao
  Singu, o que gerou a duvida C-10.
- **Desligar Campanhas agora** - apagaria a unica implementacao de envio em
  massa do ecossistema, e nenhuma outra esta pronta.
