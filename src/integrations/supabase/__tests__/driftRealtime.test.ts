import { afterAll, describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";

/**
 * E036: a guarda de drift tem de reprovar quando o banco perde uma publicacao ou
 * um REPLICA IDENTITY FULL do estado final (E035, secao 35 de
 * check-auth-gates.sql). Linha sobrando no baseline calava essa perda.
 *
 * Roda o script de verdade, com `supabase` (diff vazio) e `psql` (catalogo de
 * mentira) falsos no PATH. Cobre tambem a comparacao das funcoes de seguranca
 * (E009), que usa a mesma leitura de catalogo.
 */
const guard = readFileSync(
  join(process.cwd(), "scripts/sql/check-auth-gates.sql"),
  "utf8",
);
const lista = (nome: string) =>
  [
    ...(
      guard.match(
        new RegExp(`${nome} text\\[\\] := ARRAY\\[([^\\]]+)\\]`),
      )?.[1] ?? ""
    ).matchAll(/'(\w+)'/g),
  ].map((m) => m[1]);

const estadoFinal = [
  ...lista("_esperadas").map(
    (t) => `publication supabase_realtime public.${t}`,
  ),
  ...lista("_full").map((t) => `replica identity full public.${t}`),
].sort();

const funcoes = (
  readFileSync(
    join(process.cwd(), "scripts/check-schema-replay-drift.sh"),
    "utf8",
  ).match(/FUNCOES_SEGURANCA="([^"]+)"/)?.[1] ?? ""
)
  .split(/\s+/)
  .filter(Boolean)
  .map((f) => `${f}() ${"0".repeat(32)}`);

const dir = mkdtempSync(join(tmpdir(), "drift-realtime-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
writeFileSync(join(dir, "supabase"), "#!/bin/sh\nexit 0\n", { mode: 0o755 });
writeFileSync(
  join(dir, "psql"),
  `#!/bin/sh
case "$*" in
  *pg_get_functiondef*)
    case "$*" in
      *url-replay*) cat "${dir}/fn-replay" ;;
      *) cat "${dir}/fn-alvo" ;;
    esac ;;
  *url-replay*) cat "${dir}/replay" ;;
  *) cat "${dir}/alvo" ;;
esac
`,
  { mode: 0o755 },
);

function rodar(alvo: string[], funcoesAlvo = funcoes) {
  writeFileSync(join(dir, "fn-replay"), `${funcoes.join("\n")}\n`);
  writeFileSync(join(dir, "fn-alvo"), `${funcoesAlvo.join("\n")}\n`);
  writeFileSync(join(dir, "replay"), `${estadoFinal.join("\n")}\n`);
  writeFileSync(join(dir, "alvo"), alvo.map((l) => `${l}\n`).join(""));
  return spawnSync("bash", ["scripts/check-schema-replay-drift.sh"], {
    encoding: "utf8",
    env: {
      ...process.env,
      PATH: `${dir}${delimiter}${process.env.PATH}`,
      SUPABASE_PROJECT_REF: "teste",
      SUPABASE_ACCESS_TOKEN: "",
      SUPABASE_DB_URL: "url-alvo",
      REPLAY_DB_URL: "url-replay",
      BASELINE_ARQUIVO: join(
        process.cwd(),
        "scripts/schema-drift-baseline.txt",
      ),
      STRICT: "1",
    },
  });
}

describe.skipIf(process.platform === "win32")(
  "E036: guarda de drift do Realtime",
  () => {
    it("passa sem linha obsoleta de publicacao ou replica identity quando o alvo esta igual", () => {
      const r = rodar(estadoFinal);
      expect(estadoFinal.length).toBeGreaterThan(0);
      expect(r.status).toBe(0);
      expect(r.stdout).not.toMatch(
        /Baseline obsoleto: '(publication|replica identity) /,
      );
    });

    it.each(estadoFinal)("reprova quando o alvo perde: %s", (perdida) => {
      const r = rodar(estadoFinal.filter((l) => l !== perdida));
      expect(r.status).toBe(1);
      expect(r.stdout).toContain(perdida);
    });
  },
);

describe.skipIf(process.platform === "win32")(
  "E009: guarda das funcoes de seguranca",
  () => {
    it.each([
      ["corpo diferente", (l: string) => l.replace(/0$/, "1")],
      ["funcao ausente", () => ""],
    ])("reprova: %s no alvo", (_caso, mudar) => {
      expect(funcoes.length).toBeGreaterThan(0);
      const r = rodar(estadoFinal, [mudar(funcoes[0]), ...funcoes.slice(1)]);
      expect(r.status).toBe(1);
      expect(r.stdout).toContain("Funcao de seguranca diferente");
      expect(r.stdout).toContain(funcoes[0].split(" ")[0]);
    });
  },
);
