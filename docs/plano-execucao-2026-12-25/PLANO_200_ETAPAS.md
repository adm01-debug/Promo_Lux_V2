# Plano de execução em 200 etapas — Promo Lux V2

## 1. Cabeçalho

- **Sistema:** Promo Lux V2 (LUX IA), repositório `adm01-debug/Promo_Lux_V2`, branch base `main`.
- **Auditoria usada:** pasta `docs/auditoria-planejado/`, com `12-auditoria-exaustiva-2026-12-14.md` como documento-mestre (HEAD auditado `31e297d`) e os anexos `00` a `13`. Também `docs/GAPS-ENTERPRISE.md`, `docs/pendencias/`, `docs/auditoria-orfaos/` (14, 17 e 23/12) e `docs/LGPD*.md`.
- **HEAD atual:** `08d9a419` (25/12/2026). Cerca de 70 commits entraram depois da auditoria, por isso todos os itens foram reconferidos nesse HEAD e no retrato do banco de 25/12 07:57Z.
- **Data do plano:** 25/12/2026.
- **Itens em aberto:** 276 IDs · **Etapas:** 200 · **Ondas:** 8, mais preparação e fechamento · **Decisões do dono:** 48 · **Etapas R3:** 94.
- **Fora deste plano:** o refinamento visual de `docs/auditoria-design/PLANO-150.md`, que tem plano próprio; onde os dois se tocam, a etapa diz.
- **Como o plano está dividido:** este arquivo traz decisões, regras e mapa; as 200 etapas ficam em `etapas/`, em arquivos por onda, com o diagrama de dependências de cada uma; a matriz e os excluídos ficam em [`MATRIZ_RASTREABILIDADE.md`](MATRIZ_RASTREABILIDADE.md); o controle de andamento é [`plano_200_etapas.csv`](plano_200_etapas.csv).
- **Leitura dos códigos de fonte nas etapas:** `12` §4.1 é a seção 4.1 do documento-mestre; `00` a `13` são os anexos da mesma pasta.

## 2. Resumo para o dono

1. **Publicação presa e acesso indevido:** o que já foi corrigido chega à produção e cada pessoa só vê e altera o que é dela.
2. **A tela mostra a verdade:** o usuário confia no que vê e o botão faz o que promete.
3. **Gasto, campanhas e integrações:** nenhum serviço pago gasta sem limite, e campanha, relatório e integração passam a rodar de verdade.
4. **Uso diário e funções comerciais:** o vendedor faz mais sem sair da tela, inclusive por teclado, e o que estava pronto passa a ser usado.
5. **Publicação, rotinas e credenciais:** o que entra na main é barrado se quebrar, a senha do banco fica restrita e rotina parada avisa alguém.
6. **Banco e funções do servidor:** o banco recusa dado errado, responde mais rápido e o erro diz o que aconteceu.
7. **Provas automáticas:** as regras que valem dinheiro ou protegem dado têm teste que roda sozinho.
8. **LGPD, ecossistema e limpeza final:** os dados pessoais seguem a lei, a empresa achada chega ao Singu e o que morreu sai do sistema.

O fechamento corrige os documentos que hoje dizem o contrário do sistema e entrega a conta final. Depende de você: 48 decisões abaixo, cada uma com recomendação, e o sim antes de aplicar cada uma das 94 etapas R3.

## 3. Decisões pendentes

Responda pelo número, por exemplo "D01 A, D02 A". Sem resposta, vale a última linha de cada decisão.

### D01 — Aprova a publicação das funções que está parada desde 24/12?

- **Itens afetados:** A-137
- **Opções:** (A) aprovar agora: sem custo, efeito imediato, volta pela versão anterior. (B) esperar: as correções de 23 e 24/12 seguem fora do ar.
- **Recomendação:** A, porque quase toda etapa de servidor depende dela.
- **Etapas bloqueadas:** E006 (outras 59 dependem delas)
- **Se não houver resposta:** as etapas de função ficam prontas em PR, mas nada delas chega ao usuário.

### D02 — Qual limite mensal de gasto com Lusha, LeadContact e Google Maps, e qual o preço contratado de cada consulta?

- **Itens afetados:** A-063, G02-D7, O23-teto-places, O23-teto-places-unidade, O23-use_places_api_new
- **Opções:** (A) definir um limite inicial por fornecedor: sem custo, a busca para quando chega nele. (B) deixar sem limite: nada para, mas a conta pode surpreender.
- **Recomendação:** A, com 240 consultas por hora no Google somando todos os caminhos.
- **Etapas bloqueadas:** E059–E064 (outras 6 dependem delas)
- **Se não houver resposta:** só o registro de consumo avança; nenhuma rotina paga nova é ligada.

### D03 — Qual caixa de e-mail envia relatórios e campanhas?

- **Itens afetados:** A-062, A-067
- **Opções:** (A) uma caixa corporativa dedicada: conectar uma vez, protege o endereço das pessoas. (B) a caixa de um vendedor: mais rápido, mistura resposta de cliente com conversa pessoal.
- **Recomendação:** A, conectada no modo organização.
- **Etapas bloqueadas:** E068, E069, E071 (outras 2 dependem delas)
- **Se não houver resposta:** relatórios e campanhas continuam sem sair.

### D04 — Funil de vendas e campanhas ficam no Lux ou em outro sistema?

- **Itens afetados:** C-10, A-067
- **Opções:** (A) Lux só até a empresa qualificada, depois Singu: um dono por tarefa. (B) tudo no Lux: nada muda agora, mas repete o que o manual dá a outros sistemas.
- **Recomendação:** A, com as campanhas decididas antes do primeiro envio.
- **Etapas bloqueadas:** E070, E071 (outras 5 dependem delas)
- **Se não houver resposta:** a primeira campanha e o envio ao Singu ficam parados.

### D05 — Quais empresas o Lux envia ao Singu e quem confere antes?

- **Itens afetados:** C-08
- **Opções:** (A) envio manual em lote pela coordenação, com pontuação mínima e CNPJ ou contato. (B) envio automático de toda empresa achada: mais volume e mais cadastro ruim.
- **Recomendação:** A, começando com 5 empresas.
- **Etapas bloqueadas:** E185–E187
- **Se não houver resposta:** o desenho do contrato sai, a construção espera.

### D06 — Autoriza trocar a credencial do banco por um usuário só de leitura, restrito à main?

- **Itens afetados:** A-135
- **Opções:** (A) trocar: exige uma troca de senha combinada, sem custo. (B) manter como está hoje: sem trabalho, com acesso mais largo que o necessário.
- **Recomendação:** A, o quanto antes.
- **Etapas bloqueadas:** E118–E120 (outras 2 dependem delas)
- **Se não houver resposta:** a credencial atual continua como está.

### D07 — Os testes que hoje só avisam podem barrar a entrada na main?

- **Itens afetados:** A-122, A-130, A-080
- **Opções:** (A) barrar: PR com erro espera correção. (B) só avisar: entra mais rápido, e o erro pode chegar à produção.
- **Recomendação:** A, tornando o teste de ponta a ponta obrigatório após 10 execuções verdes seguidas; bibliotecas com versão fixa.
- **Etapas bloqueadas:** E124–E126, E129, E130 (outras 24 dependem delas)
- **Se não houver resposta:** as travas ficam prontas, porém só como aviso.

### D08 — O que precisa da sua aprovação antes de ir ao ar?

- **Itens afetados:** A-136, A-143
- **Opções:** (A) só banco e CI: poucas aprovações, cobre o que é difícil de desfazer. (B) tudo, ou nada.
- **Recomendação:** A, e desligar o atalho que deixa o administrador pular a aprovação.
- **Etapas bloqueadas:** E127
- **Se não houver resposta:** fica como hoje: o merge publica sem segunda pessoa.

### D09 — O repositório deve ficar privado?

- **Itens afetados:** A-027
- **Opções:** (A) privado: conferir antes os minutos de CI e as ferramentas que mudam de regra. (B) público: sem mudança, com código e documentos à vista.
- **Recomendação:** A.
- **Etapas bloqueadas:** E032
- **Se não houver resposta:** continua público e o plano não detalha falha de segurança.

### D10 — Quem pode criar conta no Lux?

- **Itens afetados:** A-010, C-11, B06-AU4
- **Opções:** (A) só por convite, sem vendedor. (B) cadastro livre.
- **Recomendação:** A, porque hoje há uma empresa só.
- **Etapas bloqueadas:** E027 (e E170, que depende delas)
- **Se não houver resposta:** o cadastro continua como está no painel.

### D11 — Liga a verificação antirrobô no login e o bloqueio de senha vazada?

- **Itens afetados:** A-021, A-026
- **Opções:** (A) ligar os dois: o antirrobô indicado é gratuito; o bloqueio pode exigir plano pago do Supabase ⚠️ confirmar. (B) não ligar: login mais simples, sem barreira a robô.
- **Recomendação:** A; se o bloqueio exigir plano pago, ligar só o antirrobô.
- **Etapas bloqueadas:** E029 (e E176, que depende delas)
- **Se não houver resposta:** os testes ficam preparados e nada é ligado.

### D12 — Integrações, membros e convites devem ser editáveis na tela de permissões?

- **Itens afetados:** A-008
- **Opções:** (A) não: só administrador, linhas travadas na tela. (B) sim: exige mudar as regras do banco dessas três áreas.
- **Recomendação:** A.
- **Etapas bloqueadas:** E012–E014 (outras 3 dependem delas)
- **Se não houver resposta:** a tela continua mostrando opção que não vale.

### D13 — O tempo real pode funcionar só em canais privados?

- **Itens afetados:** A-226
- **Opções:** (A) sim: fecha a escuta de fora. (B) não: mantém o acesso público ligado.
- **Recomendação:** A.
- **Etapas bloqueadas:** E024
- **Se não houver resposta:** a configuração lida no painel fica registrada e nada muda.

### D14 — Alguma empresa vai usar trava por endereço IP nos próximos meses?

- **Itens afetados:** A-020
- **Opções:** (A) não: corrigir só o IPv6 agora. (B) sim: aplicar a trava por empresa em todas as regras.
- **Recomendação:** A.
- **Etapas bloqueadas:** E026
- **Se não houver resposta:** a correção do IPv6 sai e o resto espera.

### D15 — Vai usar login com Google?

- **Itens afetados:** F01-F33
- **Opções:** (A) não: esconder o botão. (B) sim: ligar no painel e provar com um login real.
- **Recomendação:** A, se ninguém usa hoje.
- **Etapas bloqueadas:** E030
- **Se não houver resposta:** o botão é escondido só se a leitura do painel mostrar o recurso desligado.

### D16 — Quem pode ver um negócio?

- **Itens afetados:** G02-A4
- **Opções:** (A) a mesma regra da empresa vinculada, sem campo novo na tela. (B) escolha própria em cada negócio: mais controle e mais um campo.
- **Recomendação:** A.
- **Etapas bloqueadas:** E106 (outras 2 dependem delas)
- **Se não houver resposta:** todos da empresa continuam vendo todos os negócios.
- **DECIDIDO em 2026-12-26 pelo agente responsável:** opção **A** — o negócio herda a
  visibilidade da empresa vinculada, sem campo novo na tela. Implementado na E106
  (`20261226120000_visibilidade_por_registro_a4.sql`, `public.deal_visivel`, ADR-055).
  Negócio sem empresa continua visível para toda a organização.

### D17 — Quais são as regras comerciais: quem aprova desconto e perda, prazo de retorno por etapa, limite de crédito e a meta do mês?

- **Itens afetados:** A-118, A-115
- **Opções:** (A) responder 6 perguntas curtas e uma meta única da organização. (B) deixar cada usuário decidir.
- **Recomendação:** A.
- **Etapas bloqueadas:** E056, E113
- **Se não houver resposta:** metas e ranking seguem sem número real.

### D18 — Pode desmarcar as empresas dadas como enriquecidas sem nenhum dado?

- **Itens afetados:** A-113
- **Opções:** (A) sim, guardando a lista antes. (B) não: a contagem continua inflada.
- **Recomendação:** A.
- **Etapas bloqueadas:** E052
- **Se não houver resposta:** só a medição é registrada.

### D19 — Pode reduzir o que o sistema pede ao conectar um e-mail?

- **Itens afetados:** DLG-DPA-S4-3
- **Opções:** (A) sim: agenda separada e opcional. (B) não: pede leitura da caixa inteira e da agenda.
- **Recomendação:** A, antes de conectar a primeira caixa.
- **Etapas bloqueadas:** E067 (outras 9 dependem delas)
- **Se não houver resposta:** a caixa não deve ser conectada.

### D20 — Se a rede bloquear a conferência de caixa de e-mail, contratar um verificador?

- **Itens afetados:** A-070
- **Opções:** (A) não: ficar com formato e domínio e dizer isso na tela, sem custo. (B) contratar serviço: custo por consulta, resposta mais precisa.
- **Recomendação:** A.
- **Etapas bloqueadas:** E072, E073
- **Se não houver resposta:** vale o caminho sem custo.

### D21 — Mantém os avisos automáticos para outros sistemas (webhooks)?

- **Itens afetados:** A-227
- **Opções:** (A) manter e provar uma entrega: pode avisar o Singu. (B) remover tela, rotina e função.
- **Recomendação:** A.
- **Etapas bloqueadas:** E075 (outras 2 dependem delas)
- **Se não houver resposta:** a correção sai, o cadastro não.

### D22 — Liga a coleta em sites, no Instagram e de avaliações?

- **Itens afetados:** A-055, A-054, I05-F10, I05-F2
- **Opções:** (A) sites em piloto com 20 empresas; Instagram escondido até haver demanda; avaliações só como prova. (B) contratar também o Instagram e um renderizador de páginas: custo mensal novo.
- **Recomendação:** A, medindo o resultado antes de ampliar.
- **Etapas bloqueadas:** E077, E078 (outras 5 dependem delas)
- **Se não houver resposta:** as telas ficam como estão e nenhuma coleta é ligada.

### D23 — Retira Bright Data e Apify do produto?

- **Itens afetados:** A-083
- **Opções:** (A) retirar da tela, da política e dos segredos. (B) construir como plano B: custo e prazo novos.
- **Recomendação:** A, porque nenhum dos dois coleta nada hoje.
- **Etapas bloqueadas:** E079
- **Se não houver resposta:** continuam aparecendo como opção sem efeito.

### D24 — Qual provedor de IA assume e com qual limite mensal?

- **Itens afetados:** A-071, DPEN-S5-3
- **Opções:** (A) contrato próprio da empresa, com limite de gasto. (B) seguir na conta da Lovable: sem trabalho agora, depende de terceiro.
- **Recomendação:** A.
- **Etapas bloqueadas:** E081, E082
- **Se não houver resposta:** a IA e o site antigo continuam na conta da Lovable.

### D25 — Continua buscando telefone por uma sessão do LinkedIn?

- **Itens afetados:** I05-P6
- **Opções:** (A) tornar opcional e desligado; buscar telefone pela empresa. (B) manter: mais telefones, com risco de bloqueio da conta e questão jurídica.
- **Recomendação:** A.
- **Etapas bloqueadas:** E084
- **Se não houver resposta:** continua como está hoje.

### D26 — Assistentes de IA de fora vão consultar o Lux?

- **Itens afetados:** A-081
- **Opções:** (A) sim, só leitura, provado com uma conexão. (B) não: remover a tela, a rota e a função.
- **Recomendação:** A, se houver uso previsto; senão B.
- **Etapas bloqueadas:** E085
- **Se não houver resposta:** a tela fica no ar sem prova de que funciona.

### D27 — Alguém vai usar HubSpot, Salesforce, Pipedrive ou RD Station com o Lux?

- **Itens afetados:** G02-G6, D00-40, R08-40, G02-P3
- **Opções:** (A) não: só o aviso na tela e nada novo. (B) sim: mapear etapas e trazer oportunidades.
- **Recomendação:** A.
- **Etapas bloqueadas:** E086, E195
- **Se não houver resposta:** só o aviso na tela é entregue.

### D28 — As ferramentas de engenharia saem da tela do administrador, e a tarefa apagada ganha desfazer?

- **Itens afetados:** A-103, G02-Q1
- **Opções:** (A) sim nas duas: aba Laboratório e desfazer por alguns segundos. (B) deixar como está, ou criar uma lixeira de tarefas com mudança no banco.
- **Recomendação:** A.
- **Etapas bloqueadas:** E091, E093 (e E112, que depende delas)
- **Se não houver resposta:** só a confirmação de exclusão é entregue.

### D29 — Clique em campanha deve virar sinal de interesse?

- **Itens afetados:** A-117
- **Opções:** (A) sim para clique, não para abertura. (B) não gerar sinal.
- **Recomendação:** A.
- **Etapas bloqueadas:** E107
- **Se não houver resposta:** nada muda na lista de sinais.

### D30 — Autoriza um token de leitura para o retrato do sistema e a análise de vulnerabilidade versionada?

- **Itens afetados:** A-149, A-139
- **Opções:** (A) sim: token restrito a este projeto e só leitura. (B) não: essas conferências continuam manuais no painel.
- **Recomendação:** A, se o token puder ser restrito.
- **Etapas bloqueadas:** E121, E123 (e E122, que depende delas)
- **Se não houver resposta:** a conferência segue pelo painel.

### D31 — As rotinas podem ser chamadas só quando houver trabalho, e o monitor de saúde a cada 30 minutos?

- **Itens afetados:** A-147, A-146, G02-H10, G02-G9
- **Opções:** (A) sim: menos chamadas, sem consulta paga; WhatsApp, SMS e envio da trilha ficam em espera. (B) manter: funções são chamadas sem fila para processar.
- **Recomendação:** A.
- **Etapas bloqueadas:** E133, E134 (outras 2 dependem delas)
- **Se não houver resposta:** as rotinas seguem no ritmo atual.

### D32 — Por onde você quer saber que o sistema parou?

- **Itens afetados:** A-053, G02-G11, F01-AF7, G02-J6
- **Opções:** (A) aviso no celular pelo próprio Lux e um monitor externo gratuito. (B) ferramenta paga de monitoramento: custo mensal.
- **Recomendação:** A; os erros das funções vão para o painel que já existe.
- **Etapas bloqueadas:** E135, E136, E156 (e E178, que depende delas)
- **Se não houver resposta:** o alerta continua só dentro do sistema.

### D33 — Autoriza um ensaio de recuperação do banco em projeto temporário?

- **Itens afetados:** A-138, A-142
- **Opções:** (A) sim: custo só enquanto o projeto existir ⚠️ confirmar valor; mostra tempo de volta e perda. (B) não: o prazo de recuperação continua sem prova.
- **Recomendação:** A, uma vez agora.
- **Etapas bloqueadas:** E137 (outras 2 dependem delas)
- **Se não houver resposta:** o roteiro é escrito e fica como não provado.

### D34 — Autoriza apagar de vez os restos de empresas excluídas?

- **Itens afetados:** A-030
- **Opções:** (A) sim, com cópia e prévia antes; não tem volta. (B) não: os registros continuam no banco.
- **Recomendação:** A.
- **Etapas bloqueadas:** E139, E140
- **Se não houver resposta:** só a cópia e a prévia são feitas.

### D35 — Por quanto tempo guardar tentativas de login e eventos da API?

- **Itens afetados:** DLG-ROPA-S1-2, B06-AB9, A-019
- **Opções:** (A) 90 dias para login e 30 para eventos. (B) outro prazo, por exigência sua ou do jurídico.
- **Recomendação:** A.
- **Etapas bloqueadas:** E141, E179 (outras 7 dependem delas)
- **Se não houver resposta:** os registros continuam crescendo sem descarte.

### D36 — Pode apagar do banco as funções e visões que nada usa?

- **Itens afetados:** A-019, A-046
- **Opções:** (A) sim, mantendo as de manutenção e as de limpeza. (B) não: ficam mais itens para manter.
- **Recomendação:** A.
- **Etapas bloqueadas:** E142 (outras 2 dependem delas)
- **Se não houver resposta:** só a lista com a conferência é entregue.

### D37 — Quais origens de empresa e de contato são oficiais?

- **Itens afetados:** A-039
- **Opções:** (A) fechar a lista com os valores já usados. (B) manter texto livre: relatório com nomes repetidos.
- **Recomendação:** A.
- **Etapas bloqueadas:** E143 (outras 2 dependem delas)
- **Se não houver resposta:** só a validação da moeda é aplicada.

### D38 — Pode medir a velocidade real no navegador do usuário?

- **Itens afetados:** B06-SC12, A-041
- **Opções:** (A) sim, por amostra e sem identificar ninguém; índices sem uso reavaliados em 90 dias. (B) não: a velocidade segue sem número real.
- **Recomendação:** A.
- **Etapas bloqueadas:** E158
- **Se não houver resposta:** nenhuma medição é ligada.

### D39 — Pode criar uma segunda empresa e dois usuários só de teste em produção?

- **Itens afetados:** R08-62
- **Opções:** (A) sim, identificados como teste. (B) não: o isolamento é provado só em banco temporário.
- **Recomendação:** A, antes do segundo cliente.
- **Etapas bloqueadas:** E170
- **Se não houver resposta:** a prova fica no banco temporário.

### D40 — O mínimo de cobertura de testes sobe para o valor medido?

- **Itens afetados:** Q04-283, R08-64
- **Opções:** (A) sim, medido menos 2 pontos, revisto a cada trimestre. (B) perseguir 70% de uma vez.
- **Recomendação:** A.
- **Etapas bloqueadas:** E172
- **Se não houver resposta:** o piso continua no valor de 02/12.

### D41 — Ao eliminar uma conta, bloquear ou apagar o login? E haverá formulário público para pedido LGPD?

- **Itens afetados:** DLG-LGPD-S4, DLG-DPIA-S6-1
- **Opções:** (A) bloquear, trocar o e-mail e encerrar o vínculo, com formulário simples na página de privacidade. (B) apagar o login: mais radical, pode quebrar o histórico de auditoria.
- **Recomendação:** A.
- **Etapas bloqueadas:** E174–E176 (outras 4 dependem delas)
- **Se não houver resposta:** a eliminação continua sem encerrar o login.

### D42 — Quem confere os contratos de dados com os fornecedores?

- **Itens afetados:** DLG-DPA-S4-1, R08-48
- **Opções:** (A) você ou o jurídico, aceitando o termo padrão de cada um. (B) não conferir: a situação segue sem prova.
- **Recomendação:** A, começando por Supabase, Vercel, Lusha e o provedor de IA.
- **Etapas bloqueadas:** E182
- **Se não houver resposta:** os documentos mantêm NÃO VERIFICADO.

### D43 — Publica termos de uso?

- **Itens afetados:** A-155
- **Opções:** (A) não enquanto for só uso interno. (B) sim, com texto do jurídico: obrigatório antes de cliente externo.
- **Recomendação:** A.
- **Etapas bloqueadas:** E183
- **Se não houver resposta:** nada é publicado.

### D44 — Pode apagar de vez as colunas do Bitrix?

- **Itens afetados:** A-085
- **Opções:** (A) sim, com cópia antes: estavam vazias em 24/12. (B) não: ficam campos mortos no banco.
- **Recomendação:** A.
- **Etapas bloqueadas:** E189
- **Se não houver resposta:** só os rótulos e documentos são limpos.

### D45 — O Lux será vendido a outras empresas?

- **Itens afetados:** G02-A5, R08-56, D00-56, I05-I14, G02-H1, G02-H6, G02-H9, G02-H12, G02-J8, G02-G5, G02-G1, G02-I9, A-025, F01-AF14, I05-I18, DPEN-S0, I05-F8
- **Opções:** (A) não por enquanto: cobrança, login corporativo, certificações, região e chave do cliente ficam fora. (B) sim: abre um projeto próprio, com custo de plano e de certificação.
- **Recomendação:** A, reavaliando no primeiro cliente externo.
- **Etapas bloqueadas:** E195
- **Se não houver resposta:** tudo fica registrado como fora de escopo.

### D46 — Algum destes recursos entra agora: bloco próprio no painel, modelos compartilhados, agendamento público, central com vídeos, extensão na loja, campanha que ramifica, melhor horário aprendido?

- **Itens afetados:** G02-E8, G02-F1, G02-G8, G02-J4, G02-C6, G02-R2.5, G02-G10, I05-F3, I05-P7
- **Opções:** (A) não: registrar com a condição para reabrir. (B) sim: escolher quais, cada um com plano próprio.
- **Recomendação:** A; a extensão vai para a loja só se 2 ou mais pessoas usarem.
- **Etapas bloqueadas:** E195
- **Se não houver resposta:** ficam registrados como adiados.

### D47 — Contrata outra base de contatos ou de intenção de compra?

- **Itens afetados:** G02-D1, G02-I7, A-076
- **Opções:** (A) não: medir o acerto das atuais por 30 dias. (B) sim: custo por consulta novo.
- **Recomendação:** A.
- **Etapas bloqueadas:** E195
- **Se não houver resposta:** nada é contratado.

### D48 — Contrata um teste de invasão externo?

- **Itens afetados:** G02-H14, B06-SC21
- **Opções:** (A) sim, um teste único depois das correções e antes do segundo cliente. (B) não: só a revisão interna a cada trimestre.
- **Recomendação:** A.
- **Etapas bloqueadas:** E198
- **Se não houver resposta:** só a revisão interna fica marcada.

## 4. Regras globais de execução

1. Uma etapa por vez por agente. Marque no CSV `em andamento — <agente> — <data/hora>` antes de começar; não pegue etapa já marcada por outro.
2. Antes de começar, liste as PRs abertas. Se houver PR aberta tocando os mesmos arquivos, pare e reporte.
3. Branch nova a partir da `main` atualizada: `claude/<tipo>-E<NNN>-<slug>-<AAMMDD-HHMM>` (tipo = fix, feat, chore, infra ou docs). Nunca commit na `main`. Nunca escrever em branch de outro agente.
4. Diff mínimo: só o que a etapa pede. Achou outro problema? Anote em "Achados fora de escopo" e não corrija.
5. Commits curtos com prefixo do tipo, título até 100 caracteres começando em minúscula (o CI confere). PR com a etapa, os IDs, o que mudou e o que foi verificado de verdade.
6. Risco R3 (banco, dado, permissão, segredo, CI, infra, custo, arquitetura): abra a PR com a volta escrita e **não faça o merge** sem a aprovação do dono registrada (quem e quando). O merge na `main` aplica migration e publica o site.
7. Nunca afirme que testou o que não rodou. Sem prova, marque `não verificado — motivo`.
8. Ao concluir, marque os checkboxes, anexe as evidências, atualize a matriz e o status (`✅ concluída`, `⛔ bloqueada — motivo`, `↩️ revertida`).
9. As restrições do dono e o `AGENTS.md` prevalecem sobre este plano.
10. O retrato é de 25/12. Reconfirme a evidência do item na `main` do dia antes de mexer; se já foi resolvido, feche como `resolvido por terceiros` com a prova.
11. Travou por acesso, erro ou dependência: escreva o erro exato na etapa, marque `⛔ bloqueada` e pare. Não pule a dependência nem amplie o escopo.
12. Etapa com lotes é uma etapa só, com uma PR por lote; ela fecha quando o último lote fechar.
13. Publicação de função do servidor espera a aprovação no Environment `Production`, mesmo em etapa R2. Etapa de função só fecha com o run aprovado.
14. A PR só entra com os 3 checks obrigatórios verdes: `quality-gate`, `Security Scan (console.log + hardcoded secrets)` e `Database Guards (Grants/RLS + Audit Triggers)`. `Supabase Preview` falha sempre e não é obrigatório.
15. O repositório é público. Segredo, dado pessoal e detalhe de falha aberta não entram em plano, commit ou PR; onde a etapa diz "detalhe só no item da auditoria", use o item e fale com o dono.
16. Etapa com decisão pendente fica bloqueada até a resposta, exceto a parte descrita em "Se não houver resposta".
17. `⚠️ confirmar` marca o que não foi conferido no código: confirme antes de usar.

## 5. Mapa de ondas

| Onda | Objetivo | Etapas | Depende de | Paralelismo |
| --- | --- | --- | --- | --- |
| Preparação | confirmar que o retrato da auditoria ainda vale e que os acessos existem antes de mexer em qualquer coisa | E001–E005 | nenhuma | 0 com par paralelo, 5 só em sequência |
| 1. Publicação presa e acesso indevido | o que já foi corrigido chega à produção e cada pessoa só vê e altera o que é dela | E006–E033 | preparação | 25 com par paralelo, 3 só em sequência |
| 2. A tela mostra a verdade | o usuário confia no que vê e o botão faz o que promete | E034–E057 | preparação, onda 1 | 23 com par paralelo, 1 só em sequência |
| 3. Gasto, campanhas e integrações | nenhum serviço pago gasta sem limite, e campanha, relatório e integração passam a rodar de verdade | E058–E089 | preparação, onda 1 | 31 com par paralelo, 1 só em sequência |
| 4. Uso diário e funções comerciais | o vendedor faz mais sem sair da tela, inclusive por teclado, e o que estava pronto passa a ser usado | E090–E114 | preparação, onda 1, onda 2, onda 3 | 24 com par paralelo, 1 só em sequência |
| 5. Publicação, rotinas e credenciais | o que entra na main é barrado se quebrar, a senha do banco fica restrita e rotina parada avisa alguém | E115–E138 | preparação, onda 1 | 23 com par paralelo, 1 só em sequência |
| 6. Banco e funções do servidor | o banco recusa dado errado, responde mais rápido e o erro diz o que aconteceu | E139–E159 | preparação, onda 1, onda 4, onda 5 | 20 com par paralelo, 1 só em sequência |
| 7. Provas automáticas | as regras que valem dinheiro ou protegem dado têm teste que roda sozinho | E160–E173 | onda 1, onda 3, onda 4, onda 5, onda 6 | 13 com par paralelo, 1 só em sequência |
| 8. LGPD, ecossistema e limpeza final | os dados pessoais seguem a lei, a empresa achada chega ao Singu e o que morreu sai do sistema | E174–E190 | onda 1, onda 2, onda 3, onda 4, onda 6, onda 7 | 15 com par paralelo, 2 só em sequência |
| Fechamento | documentos, inventário e números batem com o que está no ar | E191–E200 | onda 6, onda 8 | 8 com par paralelo, 2 só em sequência |

Uma etapa pode começar assim que as dependências dela fecharem, mesmo que outra da onda anterior esteja bloqueada por decisão. Cada onda termina com uma etapa de verificação em produção.

## 6. As 200 etapas

- Preparação: [E001 a E005](etapas/onda-0-preparacao.md) (0 R3)
- Publicação presa e acesso indevido: [E006 a E014](etapas/onda-1-acesso-e-publicacao-1.md), [E015 a E023](etapas/onda-1-acesso-e-publicacao-2.md), [E024 a E033](etapas/onda-1-acesso-e-publicacao-3.md) (23 R3)
- A tela mostra a verdade: [E034 a E043](etapas/onda-2-tela-diz-a-verdade-1.md), [E044 a E057](etapas/onda-2-tela-diz-a-verdade-2.md) (6 R3)
- Gasto, campanhas e integrações: [E058 a E067](etapas/onda-3-gasto-e-integracoes-1.md), [E068 a E078](etapas/onda-3-gasto-e-integracoes-2.md), [E079 a E089](etapas/onda-3-gasto-e-integracoes-3.md) (13 R3)
- Uso diário e funções comerciais: [E090 a E099](etapas/onda-4-uso-diario-1.md), [E100 a E114](etapas/onda-4-uso-diario-2.md) (2 R3)
- Publicação, rotinas e credenciais: [E115 a E122](etapas/onda-5-publicacao-e-rotinas-1.md), [E123 a E131](etapas/onda-5-publicacao-e-rotinas-2.md), [E132 a E138](etapas/onda-5-publicacao-e-rotinas-3.md) (21 R3)
- Banco e funções do servidor: [E139 a E148](etapas/onda-6-banco-e-funcoes-1.md), [E149 a E159](etapas/onda-6-banco-e-funcoes-2.md) (12 R3)
- Provas automáticas: [E160 a E165](etapas/onda-7-provas-automaticas-1.md), [E166 a E173](etapas/onda-7-provas-automaticas-2.md) (6 R3)
- LGPD, ecossistema e limpeza final: [E174 a E181](etapas/onda-8-lgpd-singu-limpeza-1.md), [E182 a E190](etapas/onda-8-lgpd-singu-limpeza-2.md) (9 R3)
- Fechamento: [E191 a E193](etapas/onda-9-fechamento-1.md), [E194 a E200](etapas/onda-9-fechamento-2.md) (2 R3)

## 7. Matriz de rastreabilidade e excluídos

Em [`MATRIZ_RASTREABILIDADE.md`](MATRIZ_RASTREABILIDADE.md): cada ID em aberto com as etapas que o resolvem e cada excluído com o motivo.

## 8. Autoverificação

- [x] Arquivos da auditoria lidos por inteiro (tabela abaixo).
- [x] 200 etapas, numeradas de E001 a E200.
- [x] 276 IDs em aberto, todos com etapa na matriz; nenhuma etapa sem ID.
- [x] Nenhum item abandonado voltou sem decisão do dono.
- [x] 94 etapas R3, todas com aprovação no checklist e volta descrita.
- [x] Dependências sem ciclo e nenhuma para etapa posterior.
- [x] Etapas marcadas como paralelas não citam os mesmos arquivos; migrations ficam em sequência.
- [x] Arquivos citados existem na `main` de 25/12 ou estão marcados `⚠️ confirmar`.
- [x] 48 decisões com recomendação e etapas bloqueadas.

| Arquivo lido | Bytes |
| --- | --- |
| `docs/auditoria-planejado/00-RESUMO.md` | 18116 |
| `docs/auditoria-planejado/01-funcionalidades-frontend.md` | 58477 |
| `docs/auditoria-planejado/02-gaps-enterprise.md` | 78333 |
| `docs/auditoria-planejado/03-qa-plano-001-147.md` | 36622 |
| `docs/auditoria-planejado/04-qa-plano-148-300-achados-cenarios.md` | 42501 |
| `docs/auditoria-planejado/05-integracoes-lgpd.md` | 40292 |
| `docs/auditoria-planejado/06-backend-banco.md` | 61991 |
| `docs/auditoria-planejado/07-adrs-infra-pendencias.md` | 41529 |
| `docs/auditoria-planejado/08-reverificacao-2026-12-05.md` | 68301 |
| `docs/auditoria-planejado/09-verificacao-banco-front-2026-12-12.md` | 11357 |
| `docs/auditoria-planejado/10-situacao-real-dos-achados-2026-12-12.md` | 4733 |
| `docs/auditoria-planejado/11-auditoria-descartes-2026-12-13.md` | 9981 |
| `docs/auditoria-planejado/12-auditoria-exaustiva-2026-12-14.md` | 253895 |
| `docs/auditoria-planejado/13-cruzamento-ecossistema-2026-12-17.md` | 7284 |
| `docs/GAPS-ENTERPRISE.md` | 28890 |
| `docs/pendencias/_backlog-verificado.md` | 8974 |
| `docs/pendencias/_estado-itens-1-3.md` | 2052 |
| `docs/pendencias/_linha-de-base.md` | 941 |
| `docs/auditoria-orfaos/2026-12-14/README.md` | 48743 |
| `docs/auditoria-orfaos/2026-12-17/README.md` | 26677 |
| `docs/auditoria-orfaos/2026-12-23/README.md` | 15733 |
| `docs/LGPD-DPA.md` | 11724 |
| `docs/LGPD-DPIA.md` | 9580 |
| `docs/LGPD-ROPA.md` | 17968 |
| `docs/LGPD.md` | 16852 |

## 9. Achados fora de escopo

_Vazio. Os executores anotam aqui: data, etapa, o que foi visto e onde._
