# Registro de incidentes com dados pessoais (LGPD art. 48 · Resolução CD/ANPD nº 15/2024)

**Para que serve:** o Regulamento obriga o controlador a manter registro de **todos** os incidentes de
segurança com dado pessoal, inclusive os que ele decidiu **não** comunicar, por **no mínimo 5 anos**. Sem
registro, a decisão de não comunicar fica sem defesa diante da ANPD.

**Quem preenche:** o encarregado (`ti@promobrindes.com.br`), no passo 5 de
`docs/runbooks/INCIDENTE.md` §6.1. Uma linha por incidente, acrescentada no topo da tabela.

**Nunca escreva dado pessoal aqui.** Este arquivo é versionado em repositório público: descreva a
categoria ("e-mail corporativo de 12 contatos"), nunca o dado em si. Evidência vai por referência
(`audit_logs`, id do post-mortem), não por cópia.

| Quando soubemos (UTC) | O que aconteceu | Categoria de dado e de titular | Nº de titulares | Risco relevante? | Comunicado à ANPD | Comunicado aos titulares | Justificativa quando não comunicou | Post-mortem |
| --------------------- | --------------- | ------------------------------ | --------------- | ---------------- | ----------------- | ------------------------ | ---------------------------------- | ----------- |
| —                     | _nenhum incidente registrado até 2026-12-17_ | — | — | — | — | — | — | — |

## Como preencher cada coluna

- **Quando soubemos:** o instante em que a organização tomou conhecimento. É dele que correm os 3 dias
  úteis — não da data do ataque.
- **Risco relevante?** `sim` / `não`, pelo passo 2 do runbook (dado sensível ou de criança, volume,
  possibilidade de fraude, divulgação externa).
- **Comunicado:** data do envio e protocolo da ANPD, ou `não` com a justificativa preenchida ao lado.
- **Post-mortem:** caminho do arquivo em `docs/incidentes/<AAAA-MM-DD>-<slug>.md` (obrigatório para incidente com dado
  pessoal, qualquer severidade).

## Pendências

| Pendência                                   | Por que                                                                                                                   |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Protocolo de envio à ANPD                   | O canal (peticionamento eletrônico em `gov.br/anpd`) e o formulário vigente são conferidos pelo encarregado no momento do envio; o repositório não guarda credencial de acesso ao gov.br |
| Comunicação por meio alternativo            | Quando não houver como individualizar o titular, o Regulamento admite outro meio (publicação). O texto exato do dever está no Regulamento — **NÃO VERIFICADO** em detalhe aqui |
| Prazo em dobro para agente de pequeno porte | Depende do enquadramento do controlador, que é decisão do dono — **NÃO VERIFICADO** no repositório                           |
