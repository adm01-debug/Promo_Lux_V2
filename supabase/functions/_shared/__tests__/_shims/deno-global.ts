// `Deno` dentro do vitest (A-133). Ver `_shims/deno-asserts.ts` para o porque.
//
// Só o que os testes das edge functions usam: `Deno.test` (vira `it`),
// `Deno.env` (lê e escreve `process.env`) e `Deno.readTextFileSync`.
import { it } from "vitest";
import fs from "node:fs";

type FnDeTeste = () => void | Promise<void>;

function registrar(nomeOuDef: string | { name: string; fn: FnDeTeste }, fn?: FnDeTeste) {
  if (typeof nomeOuDef === "string") {
    it(nomeOuDef, fn as FnDeTeste);
    return;
  }
  it(nomeOuDef.name, nomeOuDef.fn);
}

const denoFalso = {
  test: registrar,
  env: {
    get: (chave: string) => process.env[chave],
    set: (chave: string, valor: string) => {
      process.env[chave] = valor;
    },
    delete: (chave: string) => {
      delete process.env[chave];
    },
    has: (chave: string) => chave in process.env,
    toObject: () => ({ ...process.env }) as Record<string, string>,
  },
  // Consulta DNS de nome de domínio: no vitest não há rede; devolve vazio.
  // (email-verify usa isto só quando `check_mx` é true; nos testes passa false.)
  resolveDns: async () => [],
  readTextFileSync: (caminho: string | URL) => fs.readFileSync(caminho, "utf8"),
  writeTextFileSync: (caminho: string | URL, dados: string) =>
    fs.writeFileSync(caminho, dados),
  cwd: () => process.cwd(),
};

const g = globalThis as unknown as { Deno?: typeof denoFalso };
if (!g.Deno) g.Deno = denoFalso;
