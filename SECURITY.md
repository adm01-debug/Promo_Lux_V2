# Politica de Seguranca

Como reportar uma vulnerabilidade na plataforma LUX IA e o que esperar do nosso lado.

## Contato

Envie o relato para **ti@promobrindes.com.br** (canal do encarregado de dados e da TI, o mesmo
publicado em `docs/LGPD.md` e na pagina `/privacidade`). Assunto sugerido:
`[SEGURANCA] <resumo em uma linha>`.

Nao abra issue publica, nao poste detalhes em redes sociais e nao teste em conta de terceiro.
Se preferir, use o canal privado do GitHub: aba **Security** > **Report a vulnerability**
(Security Advisories) neste repositorio.

## O que incluir

- Passo a passo para reproduzir, com URL, conta e horario (UTC).
- Impacto real observado: qual dado, de qual organizacao, o que um atacante consegue fazer.
- Prova de conceito minima (captura de tela, requisicao, trecho de resposta). Nao anexe dados
  pessoais de terceiros nem credenciais reais.
- Versao/commit ou data em que o problema foi visto.

## Alvos no escopo

- Aplicacao web: `https://promo-lux-v2.vercel.app`
- Funcoes de borda do projeto Supabase `pttzwlbidamibjssqiqb` (`/functions/v1/*`), incluindo a API
  publica (`public-api`) e os webhooks de entrada.
- Regras de acesso do banco (RLS, policies, RPCs `SECURITY DEFINER`, grants) que permitam ler ou
  alterar dados de outra organizacao.

## Fora do escopo

- Negacao de servico, forca bruta, spam e testes de carga.
- Engenharia social, phishing e acesso fisico.
- Vulnerabilidades em servicos de terceiros (Supabase, Vercel, provedores de dados) — reporte ao
  fornecedor; se o impacto chegar a nossa plataforma, avise-nos tambem.
- Ausencia de cabecalhos ou melhores praticas sem impacto demonstravel.
- Relatorios gerados automaticamente por scanner, sem prova de exploracao.

## Prazos que assumimos

| Etapa | Prazo alvo |
|---|---|
| Acuse de recebimento | ate 5 dias uteis |
| Triagem com severidade e decisao | ate 10 dias uteis |
| Correcao de falha critica (dado de outra organizacao exposto, execucao remota, segredo vazado) | ate 30 dias |
| Correcao de falha media ou baixa | proximo ciclo de release |

Se o prazo nao puder ser cumprido, avisamos o relator com a nova data e o motivo.

## O que pedimos

- Deixe o sistema no estado em que encontrou; nao apague, altere nem copie dados de clientes.
- Use apenas a sua propria conta e dados de teste que voce mesmo criou.
- Nos de ate 90 dias para corrigir antes de qualquer divulgacao publica; combinamos o texto com voce.

## Salvo-conduto

Consideramos pesquisa de seguranca feita dentro destas regras como uso autorizado. Nao vamos
tomar medida legal nem suspender conta por relato de boa-fe que siga este documento. Esta
autorizacao nao vale para quem causa dano, acessa dados de terceiros ou usa o achado para
extorsao.

## Programa de recompensa

Nao existe programa de recompensa financeira no momento. Reconhecemos o relato no
`CHANGELOG.md` ou na nota de release, se o relator concordar em ser citado.

## Revisao interna e teste de invasao externo

- **Revisao interna:** a cada trimestre, pela TI, sobre os alvos no escopo acima. A primeira esta
  marcada para ate **31/03/2027**.
- **Teste de invasao externo:** nao esta contratado; depende de decisao do dono do produto. Se for
  aprovado, cobre o site, a API publica e o isolamento entre organizacoes, numa copia de teste com
  dados sinteticos, em data marcada depois que as correcoes estiverem no ar. Teste contra producao
  so com autorizacao escrita do dono e dos fornecedores.
- **Relatorios:** achados e relatorios ficam fora deste repositorio, que e publico.

---
Ultima revisao: 2026-12-27. Ao mudar o canal de contato, atualize tambem
`public/.well-known/security.txt`, `docs/LGPD.md` e `src/pages/PrivacyPolicy.tsx`.
