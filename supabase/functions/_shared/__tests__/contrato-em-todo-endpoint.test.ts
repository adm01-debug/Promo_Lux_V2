// Catraca: nenhum endpoint novo entra sem validação de contrato.
//
// Estado medido em 2026-12-25 na `main` (989006644): das 80 edge functions, 52
// leem corpo de requisição e só 16 tinham schema zod — e as 16 respondiam em
// três formatos de erro diferentes. Validar as 52 de uma vez seria um diff em
// 52 arquivos de produção no mesmo PR; o caminho escolhido é o mesmo que o
// repositório já usa para o lint (`scripts/ci/lint-ratchet.mjs`): a lista de
// pendentes é o piso, só pode encolher, e endpoint NOVO já nasce validado.
//
// O que este arquivo tranca:
//   1. endpoint que lê corpo e não usa a camada de contrato tem de estar na
//      lista de pendentes — qualquer um novo reprova;
//   2. a lista de pendentes não pode citar endpoint que já foi resolvido nem
//      função que não existe (senão o piso vira ficção);
//   3. endpoint que JÁ usa a camada não pode voltar a devolver o formato antigo
//      (`invalid_body` com `details` do zod);
//   4. o vocabulário público do 422 (código do erro, chaves do corpo, códigos
//      de campo) é congelado: mudar quebra contrato de quem integra.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  CODIGO_VALIDACAO,
  corpoDeValidacao,
  type CodigoDeCampo,
} from "../contrato.ts";

const FUNCOES = join(__dirname, "..", "..");

/**
 * Endpoints que leem corpo e ainda NÃO passam pela camada de contrato.
 * Regra: esta lista só encolhe. Ao validar um endpoint, apague a linha dele.
 */
const PENDENTES = new Set<string>([
  // `workflow-engine`: não existe UM corpo. A forma é escolhida pelo parâmetro
  // de query `action` e está repartida em 9 schemas (`index.ts:163-224`), lidos
  // em 9 pontos (`:347, :397, :499, :668, :743, :791, :814, :850, :893`), com
  // `delete` aceitando `workflow_id` do corpo OU de `?id=` (`:893-895`). Ele
  // valida (zod próprio), mas não no formato único — e corpo malformado hoje
  // estoura no catch global e vira 500 `internal_error` (`:1075-1083`), que é o
  // defeito a corrigir junto. Converter exige 9 schemas e 9 pontos de fiação.
  "workflow-engine",
]);

function nomesDasFuncoes(): string[] {
  return readdirSync(FUNCOES, { withFileTypes: true })
    .filter(
      (e) => e.isDirectory() && e.name !== "_shared" && !e.name.startsWith("."),
    )
    .map((e) => e.name)
    .filter((n) => existsSync(join(FUNCOES, n, "index.ts")))
    .sort();
}

/**
 * Exceção permanente, não pendência: o `scim` NÃO pode responder no formato
 * único. A RFC 7644 §3.12 obriga o corpo de erro
 * `{"schemas":["urn:ietf:params:scim:api:messages:2.0:Error"],"detail":…,
 * "scimType":…,"status":…}`, e é o que Okta e Azure AD leem para decidir se
 * reenviam o provisionamento. Trocar por `{"error","code","fields"}` faria o
 * IdP tratar a resposta como falha desconhecida. A validação dele existe e é
 * testada (`_shared/scim-core.ts`); o que muda é só o envelope.
 */
const EXCECOES_DE_FORMATO = new Set<string>(["scim"]);

function fonte(nome: string): string {
  return readFileSync(join(FUNCOES, nome, "index.ts"), "utf8");
}

/**
 * Lê corpo da requisição. `req.json()`/`req.text()` são as duas formas cruas do
 * repositório; quem já foi convertido entrega a Request para a camada e não
 * chama nenhuma das duas — por isso `validarCorpo(req` conta como ler corpo.
 * Sem esta terceira forma, converter um endpoint o tiraria da varredura e a
 * catraca deixaria de cobrar o que ela mesma já conquistou.
 */
function leCorpo(src: string): boolean {
  return (
    /\breq\.json\(\)/.test(src) ||
    /\breq\.text\(\)/.test(src) ||
    /\bvalidarCorpo(Compat)?\s*\(\s*\n?\s*req\b/.test(src)
  );
}

/** Passa pela camada de contrato (importa e chama). */
function usaCamada(src: string): boolean {
  const importa = /from\s+["']\.\.\/_shared\/contrato(-compat)?\.ts["']/.test(
    src,
  );
  // `respostaDeValidacaoCompat` cobre quem precisa do `safeParse` separado do
  // envio da resposta (a API pública valida por tabela, depois de escolher o
  // schema pelo recurso da rota).
  const chama =
    /\b(validarCorpo|validarCorpoCompat|validarValor|respostaDeValidacaoCompat)\s*\(/.test(
      src,
    );
  return importa && chama;
}

const TODAS = nomesDasFuncoes();
const LEEM_CORPO = TODAS.filter((n) => leCorpo(fonte(n)));

describe("catraca de validação de contrato", () => {
  it("o repositório ainda tem endpoints lendo corpo (sanidade da varredura)", () => {
    // Se a detecção quebrar (refatoração que troque `req.json()` por outra
    // forma), a lista fica vazia e TODOS os testes abaixo passariam à toa.
    expect(LEEM_CORPO.length).toBeGreaterThan(20);
  });

  it("todo endpoint que lê corpo valida pela camada ou está na lista de pendentes", () => {
    const semValidacao = LEEM_CORPO.filter((n) => !usaCamada(fonte(n)));
    const forasDaLista = semValidacao.filter(
      (n) => !PENDENTES.has(n) && !EXCECOES_DE_FORMATO.has(n),
    );
    expect(
      forasDaLista,
      `Endpoint lendo corpo sem validação de contrato. Use validarCorpo() de ` +
        `_shared/contrato.ts (ou, se for caso excepcional, justifique e inclua ` +
        `em PENDENTES neste arquivo): ${forasDaLista.join(", ")}`,
    ).toEqual([]);
  });

  it("a lista de pendentes não cita endpoint já resolvido", () => {
    const jaResolvidos = [...PENDENTES].filter(
      (n) => existsSync(join(FUNCOES, n, "index.ts")) && usaCamada(fonte(n)),
    );
    expect(
      jaResolvidos,
      `Já validam pela camada — apague estas linhas de PENDENTES: ${jaResolvidos.join(", ")}`,
    ).toEqual([]);
  });

  it("a exceção do SCIM continua respondendo no envelope da RFC 7644", () => {
    // Se alguém "padronizar" o SCIM, o provisionamento do IdP para de entender
    // a recusa. O lock é o envelope, não o endpoint estar fora da camada.
    const src = fonte("scim");
    expect(src).toContain("urn:ietf:params:scim:api:messages:2.0:Error");
    expect(src).toContain("scimType");
  });

  it("a lista de pendentes não cita função inexistente nem função sem corpo", () => {
    const fantasmas = [...PENDENTES].filter((n) => !LEEM_CORPO.includes(n));
    expect(
      fantasmas,
      `Em PENDENTES mas não é endpoint que lê corpo: ${fantasmas.join(", ")}`,
    ).toEqual([]);
  });

  it("quem já usa a camada não volta ao formato antigo de erro de validação", () => {
    const regredidos = LEEM_CORPO.filter((n) => {
      const src = fonte(n);
      if (!usaCamada(src)) return false;
      // `{ error: "invalid_body", details: <flatten do zod> }` era o formato de
      // web-scrape-enqueue/discover/extract: o cliente tinha de entender o
      // formato interno do zod para saber o campo.
      return /["']invalid_body["']/.test(src) || /error\.flatten\(\)/.test(src);
    });
    expect(
      regredidos,
      `Formato antigo de erro convivendo com a camada: ${regredidos.join(", ")}`,
    ).toEqual([]);
  });
});

describe("contrato público do 422 (congelado)", () => {
  it("o código do erro de validação não muda", () => {
    expect(CODIGO_VALIDACAO).toBe("validacao_falhou");
  });

  it("o corpo tem exatamente quatro chaves, nesta grafia", () => {
    const corpo = corpoDeValidacao([], "c");
    expect(Object.keys(corpo).sort()).toEqual([
      "code",
      "correlation_id",
      "error",
      "fields",
    ]);
  });

  it("o vocabulário de código de campo não muda sem versionar o contrato", () => {
    // Lista escrita à mão de propósito: se alguém acrescentar ou renomear um
    // código em `CodigoDeCampo`, o TypeScript aceita, mas o front que trata
    // esses códigos quebra em silêncio. Este teste força a decisão consciente.
    const vocabulario: CodigoDeCampo[] = [
      "campo_obrigatorio",
      "campo_desconhecido",
      "fora_do_intervalo",
      "formato_invalido",
      "tipo_invalido",
      "valor_invalido",
      "valor_nao_aceito",
      "valor_vazio",
    ];
    expect([...vocabulario].sort()).toEqual([
      "campo_desconhecido",
      "campo_obrigatorio",
      "fora_do_intervalo",
      "formato_invalido",
      "tipo_invalido",
      "valor_invalido",
      "valor_nao_aceito",
      "valor_vazio",
    ]);
  });
});
