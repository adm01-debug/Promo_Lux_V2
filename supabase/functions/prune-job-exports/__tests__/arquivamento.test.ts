import { assert, assertEquals, assertFalse } from "jsr:@std/assert@1";
import { copiarParaArquivo, type ClienteStorage } from "../arquivamento.ts";

/**
 * E090: "nada apagado sem arquivar". A regra vive em `copiarParaArquivo`:
 * quem chama so remove o objeto ativo depois de receber { bytes }. Os testes
 * abaixo cobrem os modos de falha que, se passassem, deixariam um CSV apagar
 * em silencio.
 */

type Objetos = Record<string, Uint8Array>;

function clienteFalso(
  ativo: Objetos,
  arquivo: Objetos,
  falhas: {
    leitura?: boolean;
    escrita?: boolean;
    conferencia?: boolean;
    truncar?: boolean;
  } = {},
): ClienteStorage & { arquivo: Objetos; uploads: number } {
  const api = {
    arquivo,
    uploads: 0,
    storage: {
      from: (bucket: string) => ({
        download: async (caminho: string) => {
          if (falhas.leitura)
            return { data: null, error: { message: "bucket offline" } };
          const fonte = bucket === "job-exports" ? ativo : arquivo;
          const bytes = fonte[caminho];
          if (!bytes)
            return { data: null, error: { message: "nao encontrado" } };
          return {
            data: new Blob([new Uint8Array(bytes).buffer as ArrayBuffer]),
            error: null,
          };
        },
        upload: async (caminho: string, conteudo: ArrayBuffer | Uint8Array) => {
          api.uploads += 1;
          if (falhas.escrita)
            return {
              data: null,
              error: { message: "sem permissao no bucket frio" },
            };
          const bytes =
            conteudo instanceof Uint8Array
              ? conteudo
              : new Uint8Array(conteudo);
          arquivo[caminho] = falhas.truncar
            ? bytes.slice(0, Math.max(0, bytes.length - 1))
            : bytes;
          return { data: { path: caminho }, error: null };
        },
      }),
    },
  };
  return api as unknown as ClienteStorage & {
    arquivo: Objetos;
    uploads: number;
  };
}

const CONTEUDO = new TextEncoder().encode("id,nome\n1,Ana\n");
const CAMINHO = "u1/j1/e1.csv";

Deno.test(
  "copia confirmada devolve o tamanho e guarda o byte no bucket frio",
  async () => {
    const ativo = { [CAMINHO]: CONTEUDO };
    const arquivo: Objetos = {};
    const cli = clienteFalso(ativo, arquivo);
    const r = await copiarParaArquivo(cli, CAMINHO);
    assertEquals(r, { bytes: CONTEUDO.byteLength });
    assertEquals(Array.from(arquivo[CAMINHO]), Array.from(CONTEUDO));
  },
);

Deno.test("falha ao ler o original nao apaga: devolve erro", async () => {
  const cli = clienteFalso({ [CAMINHO]: CONTEUDO }, {}, { leitura: true });
  const r = await copiarParaArquivo(cli, CAMINHO);
  assert("erro" in r);
  assertEquals(cli.uploads, 0);
});

Deno.test(
  "falha ao gravar no bucket frio devolve erro (quem chama nao apaga)",
  async () => {
    const arquivo: Objetos = {};
    const cli = clienteFalso({ [CAMINHO]: CONTEUDO }, arquivo, {
      escrita: true,
    });
    const r = await copiarParaArquivo(cli, CAMINHO);
    assert("erro" in r);
    assertFalse(CAMINHO in arquivo);
  },
);

Deno.test("copia truncada (tamanho diferente) e recusada", async () => {
  const cli = clienteFalso({ [CAMINHO]: CONTEUDO }, {}, { truncar: true });
  const r = await copiarParaArquivo(cli, CAMINHO);
  assert("erro" in r);
  assert(("erro" in r ? r.erro : "").includes("tamanho diferente"));
});

Deno.test(
  "objeto inexistente no bucket ativo devolve erro, nunca bytes 0",
  async () => {
    const cli = clienteFalso({}, {});
    const r = await copiarParaArquivo(cli, CAMINHO);
    assert("erro" in r);
  },
);

Deno.test("arquivo vazio nao e aceito como copia confirmada", async () => {
  const cli = clienteFalso({ [CAMINHO]: new Uint8Array(0) }, {});
  const r = await copiarParaArquivo(cli, CAMINHO);
  assert("erro" in r);
});
