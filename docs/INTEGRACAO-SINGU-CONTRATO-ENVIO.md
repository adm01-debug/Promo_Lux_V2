# Contrato de envio de empresas do Lux ao Singu (E184)

**Status:** desenhado em 2026-12-27 · **Rastreio:** C-08 · **Escopo:** desenho; a implementação é a E185.

## 1. Por que existe

Hoje o espelho é **mão única**: o `sync-espelho` **lê** do Singu
(`mirror_suppliers` 1.944, `mirror_contacts` 1.883, `mirror_carriers` 388 em 2026-12-27)
e do DP (`mirror_employees` 16). Não existe nenhuma escrita do Lux para o Singu.

O efeito no negócio: uma empresa que o Lux prospectou, qualificou e marcou como ICP **não entra
no rodízio de carteira** do Singu. O vendedor precisa cadastrá-la de novo lá, e a mesma empresa
passa a existir com dois cadastros e dois históricos.

Este documento fixa **o que** os dois sistemas trocam. A E185 implementa a entrada autenticada
no lado do Singu; nada aqui autoriza escrita direta nas tabelas do Singu.

## 2. Direção e autenticação

- **Direção:** Lux → Singu, sempre **por RPC autenticada do Singu**, nunca por `INSERT` direto
  na tabela. Motivo: o Singu tem trigger de auditoria, deduplicação e carteira; escrever na
  tabela fura os três.
- **Credencial:** chave **anônima/publishable** do Singu + login de serviço com papel restrito
  (`lux_integrador`), **não** a `SINGU_SECRET_KEY` que o espelho usa para ler. A chave secreta
  dá acesso total; o integrador só pode chamar uma função.
- **Transporte:** HTTPS, `POST` de um lote por vez, `Idempotency-Key` = hash do lote.
- **Limite:** até **50 empresas por chamada**, 30 s de prazo, 3 tentativas com espera crescente
  (400 ms × tentativa, o mesmo padrão do `buscar()` em `sync-espelho/index.ts:70-97`).

## 3. Campos do lote (Lux → Singu)

Só o que o Singu precisa para cadastrar e distribuir. Cada campo diz de onde sai no Lux.

| Campo | Obrigatório | Origem no Lux | Regra |
| --- | --- | --- | --- |
| `origem` | sim | constante | `"promo_lux"` — é o que permite ao Singu saber a fonte |
| `origem_id` | sim | `companies.id` | UUID do Lux; volta em todo retorno e é a chave de conferência |
| `cnpj` | sim, quando existir | `companies.cnpj` | **só dígitos**; 14 posições; validado pelo dígito verificador antes de enviar |
| `razao_social` | sim | `companies.name` | até 200 caracteres |
| `nome_fantasia` | não | `companies.name` quando diferente | até 200 |
| `dominio` | sim, quando não houver CNPJ | derivado de `companies.website` | host em minúsculas, sem `www.`, sem caminho |
| `situacao` | sim | constante | `"NAO_ATIVADO"` — a empresa entra sem carteira atribuída |
| `icp` | sim | marcação de ICP do Lux | booleano; `true` coloca a empresa no rodízio de carteira |
| `segmento` | não | `companies.sector` | até 100 |
| `cidade` / `uf` | não | `companies.location` | UF em duas letras maiúsculas |
| `telefone` | não | `companies.phone`, já normalizado | só dígitos, com DDI 55 e DDD |
| `site` | não | `companies.website` | URL completa com esquema |
| `score_lux` | não | `companies.ipc_score` | inteiro 0–100; é informação, o Singu não decide por ele |
| `qualificado_em` | não | `companies.updated_at` no momento da qualificação | ISO 8601 com fuso |

**Nunca vão neste lote:** pessoa física, e-mail ou telefone de contato, `stakeholders`,
currículo, dado de sócio. A E184 proíbe contato sem base legal definida, e a ROPA não cobre
esse fluxo — por isso o lote é **empresa, não pessoa**.

## 4. Chave de deduplicação

Ordem de precedência, sempre a primeira que existir:

1. **CNPJ** (14 dígitos) — chave forte. Mesmo CNPJ = mesma empresa, sempre.
2. **Domínio** do site, quando não houver CNPJ. Provedor gratuito
   (`gmail`, `hotmail`, `outlook`, `yahoo`, `live`, `icloud`, `bol`, `uol`, `terra`, `protonmail`,
   `aol`, `msn`, `ig`, `globamail`, `zipmail`) **não identifica empresa** e é descartado — a mesma
   lista que o `crm-funil.ts:46-47` usa no funil.
3. **`origem` + `origem_id`** — só para o caso de a empresa já existir sem CNPJ e sem domínio.
   Nesse caso o Singu devolve `ja_existia` e não cria.

Sem CNPJ **e** sem domínio, a linha **não é enviada**: vai para o relatório como
`sem_chave` e o Lux tenta enriquecer o CNPJ antes (é o assunto da E101).

Colisão de CNPJ com cadastro divergente de razão social **não sobrescreve** o Singu: devolve
`conflito` com os dois valores, e quem decide é uma pessoa do lado do Singu.

## 5. Retorno (Singu → Lux)

```json
{
  "lote": "hash-do-lote",
  "recebidas": 50,
  "resultados": [
    {
      "origem_id": "uuid-do-lux",
      "status": "criada",
      "singu_id": "uuid-no-singu",
      "chave_usada": "cnpj",
      "carteira": "atribuida",
      "aviso": null
    },
    {
      "origem_id": "uuid-do-lux",
      "status": "ja_existia",
      "singu_id": "uuid-no-singu",
      "chave_usada": "cnpj",
      "carteira": "mantida",
      "aviso": null
    },
    {
      "origem_id": "uuid-do-lux",
      "status": "conflito",
      "singu_id": "uuid-no-singu",
      "chave_usada": "cnpj",
      "carteira": null,
      "aviso": "razao_social divergente: Lux='X', Singu='Y'"
    },
    {
      "origem_id": "uuid-do-lux",
      "status": "rejeitada",
      "singu_id": null,
      "chave_usada": null,
      "carteira": null,
      "aviso": "cnpj invalido"
    }
  ]
}
```

Estados possíveis: `criada`, `ja_existia`, `conflito`, `rejeitada`. **Não existe `erro` na
resposta por item** — erro de infraestrutura é HTTP ≥ 400 no lote inteiro, e o Lux reenvia. Isso
evita o caso de meio lote aplicado sem o Lux saber.

O Lux grava o retorno em `companies.singu_id` (coluna nova, E185) e em `deal_activities`; o
`sync-espelho` passa então a conseguir casar a empresa pelo `singu_id` em vez de só pelo
domínio, o que fecha o ciclo.

## 6. Corte mínimo para enviar

Uma empresa entra no lote **somente** se todas forem verdadeiras:

1. tem `cnpj` válido **ou** `dominio` que não seja provedor gratuito;
2. está marcada como ICP no Lux;
3. tem situação `NAO_ATIVADO` do lado do Singu (não é enviada para sobrescrever carteira em uso);
4. não está na lixeira (`companies.deleted_at is null`);
5. não foi enviada com sucesso nas últimas **24 h** (evita reenvio em rajada quando a rotina
   roda de hora em hora).

## 7. Volume e cadência

Em 2026-12-27 o banco tem **90 empresas**. Um lote de 50 cobre todas em duas chamadas. A rotina
não precisa de fila: roda **após a qualificação** (quando a marca de ICP muda) e reexecuta o que
ficou com `conflito` ou `rejeitada` no dia seguinte. Acima de 10 mil empresas a decisão de fila
precisa ser revista.

## 8. O que este contrato deliberadamente não faz

- Não envia **contato** (`stakeholders`) nem pessoa do contato — exige base legal que a ROPA
  ainda não cobre.
- Não **apaga** empresa no Singu quando ela sai do ICP. Sai do rodízio por situação, não por
  exclusão.
- Não envia **preço, proposta ou condição comercial** — é regra do dono e o repositório é público.
- Não usa a `SINGU_SECRET_KEY` do espelho para escrever.

## 9. Aberto para a E185

| Item | Quem decide |
| --- | --- |
| Nome do papel `lux_integrador` e da RPC no Singu | dono do Singu |
| Se o `conflito` de razão social deve criar ticket ou só alertar | dono do negócio |
| Se empresa `NAO_ATIVADO` sem ICP pode entrar só como cadastro (sem rodízio) | dono do negócio |