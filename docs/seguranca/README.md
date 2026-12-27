# Segurança: revisão interna e teste de invasão

Este diretório guarda os relatórios **internos** de segurança. Nada aqui vai para o
repositório público: o repositório é público e um relatório de vulnerabilidades é um mapa
para quem quer atacar.

## O que já existe

- `SECURITY.md` e `public/.well-known/security.txt`: canal de divulgação responsável.
- Revisão interna de segurança trimestral, definida em `CONTRIBUTING.md` (seção "Revisão de
  código: quem revisa e em quanto tempo").

## Revisão interna — roteiro do trimestre

1. **Funções privilegiadas**: as que usam `service_role` ou `security definer`. Conferir se
   validam quem chama antes de agir (achado A-018 da auditoria: 149 funções privilegiadas
   abertas a usuário logado).
2. **Isolamento entre organizações**: toda consulta que recebe `organization_id` como
   parâmetro precisa conferir se o usuário pertence a ela.
3. **RLS**: tabela em `public` sem `enable row level security` ou sem policy.
4. **Segredos**: chave que aparece no bundle (`VITE_*`), log ou resposta.
5. **Dependências**: alertas do Dependabot abertos há mais de 30 dias.

Resultado de cada rodada: um arquivo `AAAA-TT-revisao-interna.md` neste diretório, com
achado, severidade, responsável e PR que corrigiu.

## Teste de invasão externo — depende de decisão (D48)

A contratação de um teste externo é **decisão do dono do negócio** (custo), registrada como
D48 no plano: `docs/plano-execucao-2026-12-25/PLANO_200_ETAPAS.md`.

Enquanto D48 não for respondida, vale o plano abaixo como escopo pronto para contratar:

### Escopo sugerido

| Frente | O que entra | O que fica fora |
| --- | --- | --- |
| Aplicação web | login, troca de organização, convites, painéis, upload | conta de outro cliente real |
| API pública | `/functions/v1/public-api` com `X-API-Key` | chave de produção |
| Isolamento entre organizações | tentar ler dado de organização alheia | — |
| Edge functions | as que aceitam entrada do usuário | as de cron com segredo |
| Infraestrutura | headers, CORS, rate limit, exposição de storage | servidor do provedor |

### Ambiente

- **Cópia de teste com dados sintéticos**, não produção. Produção só com autorização escrita
  do dono **e** dos fornecedores citados na política.
- Janela combinada com antecedência e canal direto com o responsável técnico durante o teste.

### Janela recomendada

Depois das correções da auditoria (ondas 0 a 8) estarem no ar e antes do segundo cliente
entrar — é o que D48 opção A propõe. Testar antes corrige menos e custa o mesmo.

### Entrega esperada

Relatório com severidade por achado. Cada achado vira PR (`fix(seguranca): ...`) ou aceite
registrado no próprio relatório com a justificativa técnica. Relatório não vai para o
repositório público.

## Achados já conhecidos (não é novidade para o teste)

- A-018: 149 funções privilegiadas abertas a usuário logado.
- A-017: 5 edges usam a primeira empresa do usuário em vez da organização do contexto.
- A-001: consulta via MCP liberada para admin de plataforma sem cofre de credencial.