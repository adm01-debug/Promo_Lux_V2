# Voltar atrás (rollback) — site, banco e edge functions

Ler quando algo publicado quebrou e precisa voltar ao estado anterior. Três caminhos
independentes: **site**, **banco** e **edge functions**. Cada um tem um custo diferente —
o do banco é o único que pode perder dado.

> Regra de ouro: rollback **não** conserta a causa. Abra a correção em branch nova
> (`fix:`) ao mesmo tempo; o rollback só compra tempo.

---

## 0. Antes de tudo — qual é a produção de verdade

Medido em **2026-11-29**:

| Endereço | Responde | É produção? |
|---|---|---|
| `https://promo-lux-v2.vercel.app` | 200 | **SIM** — `gh api repos/.../deployments` mostra um deploy `Production` com `success` a cada merge em `main` |
| `https://lux-ai-company-finder.lovable.app` | 200 | **NÃO** — bundle congelado (`index-DmP-k5SW.js`, 273 KB) sem nenhuma rota atual: `/status`, `/survey`, `/monitoring`, `/admin` e `/scrape` estão **ausentes**. O Vercel tem todas |

Responder 200 **não** prova que o endereço está atualizado. Para saber se um endereço
carrega a `main`, compare o `assets/index-*.js` que ele serve com o do Vercel.

---

## 1. Voltar o site (Vercel)

**Quem pode:** qualquer pessoa com acesso ao projeto `promo-brindes-2027/promo-lux-v2` na Vercel.
**Tempo:** ~1 minuto para promover; ~2 minutos até o domínio servir a versão antiga.

O Vercel guarda **todos** os deploys de produção. Promover um deploy anterior é
instantâneo porque o artefato já está construído — não há rebuild.

1. Abra **Vercel → projeto `promo-lux-v2` → aba Deployments**.
2. Filtre por **Production**.
3. Encontre o deploy com o commit bom (o SHA do último merge que funcionava).
4. Menu `⋯` → **Promote to Production** (ou *Instant Rollback*).
5. Confira o SHA servido: `curl -s https://promo-lux-v2.vercel.app/ | findstr index-` deve
   mudar para o `index-*.js` do deploy promovido.

**Isso desfaz o código, não o banco.** Se o merge quebrado também aplicou migration, o
caminho 2 continua necessário.

**Como saber que funcionou:** o `assets/index-*.js` servido é o do deploy promovido e a
tela que estava quebrada volta. Se o erro persistir com o bundle antigo, a causa está no
banco ou em edge function — vá para os caminhos 2 ou 3.

**Voltar depois:** o mesmo procedimento, promovendo de novo o deploy mais recente.

---

## 2. Voltar uma migration (o único caminho que pode perder dado)

**Quem pode:** quem tem `SUPABASE_DB_URL` no ambiente `production` do GitHub (regra 8).
**Tempo:** 15–40 minutos — a inversa precisa ser escrita, revisada e aprovada.

**Não existe desfazer automático.** O `.github/workflows/db-migrations.yml` só faz
`supabase db push` para frente; não há `db reset` em produção e não deve haver. O Supabase
não guarda o estado anterior das tabelas.

Procedimento:

1. **Pare a sangria primeiro.** Se a migration apagou ou corrompeu dado, promova o deploy
   anterior (caminho 1) antes de qualquer SQL — a versão antiga do app pode deixar de usar
   a coluna/tabela nova.
2. **Escreva a inversa** como migration nova: `supabase migration new rollback_<slug>`.
   Ela é uma migration normal e passa pelo mesmo fluxo (PR → dry-run em `staging` →
   aprovação em `production`).
3. **Ordem da inversa:** `DROP` do que foi criado (trigger → função → índice → coluna →
   tabela); `CREATE` do que foi removido. Respeite dependências contrárias: nada é
   apagado antes de quem depende dele.
4. **Perda de dado — diga na PR.** Recriar uma coluna apagada **não** traz o conteúdo de
   volta. Se a coluna tinha dado, a inversa recria vazia e você declara isso na PR:
   "perda aceita: coluna X, N linhas". Sem esse registro explícito a migration não passa.
5. **Backup antes** quando a inversa envolve tabela com dado de produção:
   `pg_dump` da(s) tabela(s) afetada(s) para fora do banco.

**Nunca** rode SQL manual no banco de produção por fora do fluxo de migrations — é a
única forma de o schema versionado deixar de refletir o banco real.

**Como saber que funcionou:** `supabase db diff` local contra produção fica vazio, e
`Database Guards` do CI fica verde na PR da inversa.

---

## 3. Voltar uma edge function

**Quem pode:** quem aprova o Environment `Production` no repositório.
**Tempo:** ~5 minutos (mais a aprovação do Environment).

Edge functions sobem por `.github/workflows/edge-functions-deploy.yml` (jobs `plan` e
`apply`, ambos no Environment `Production`). O que está no ar é sempre o que o repositório
diz — então voltar = reverter no repositório e deixar o workflow publicar.

1. Identifique o commit que mudou a função: `git log --oneline -- supabase/functions/<nome>/`.
2. `git revert <sha>` numa branch nova `fix:` **só daquela função** (não reverta o merge
   inteiro — leva junto o que não tem nada a ver).
3. Abra a PR, mergeie e **aprove o run no Environment `Production`**.
4. Confirme no log do `apply` que a função foi publicada.

**Não** publique por `supabase functions deploy` na máquina local: o que está no ar
passaria a ser o que só existe na máquina de quem rodou, e a próxima execução do workflow
sobrescreveria sem ninguém saber.

**Como saber que funcionou:** invoque a função com uma requisição real (`curl` com o JWT de
teste, ou a tela que a usa) e veja a resposta antiga.

---

## 4. Ordem recomendada quando o incidente é desconhecido

| Sintoma | Caminho |
|---|---|
| Tela branca, erro de JS, rota 404 — app não carrega | 1 (site) |
| App carrega mas uma consulta falha / coluna inexistente | 1 e depois 2 |
| Só uma ação específica falha (webhook, enriquecimento, exportação) | 3 |
| Dado sumiu | 2, **com backup antes** |

---

## 5. Registro do incidente

Depois de estabilizar, registre em `docs/qa/05-PROGRESSO.md`: o SHA que quebrou, o que foi
promovido/revertido, o tempo até estabilizar e o que a inversa custou em dado. Sem esse
registro a próxima pessoa repete o diagnóstico do zero.
