// Guard da E128 (scripts/check-actions-pinned.sh): o que ele reprova e o registro
// dele no dispatcher. Rode: node --test scripts/ci/check-actions-pinned.unit.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "../..");
const sha = "a".repeat(40);

const guarda = (...args) =>
  spawnSync("bash", [join(raiz, "scripts/check-actions-pinned.sh"), ...args], {
    encoding: "utf8",
  });

function comUses(t, valor) {
  const dir = mkdtempSync(join(tmpdir(), "e128-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, "x.yml"), `steps:\n  - uses: ${valor}\n`);
  return guarda(dir);
}

test("guard reprova referência que o dono da ação pode mover", (t) => {
  for (const valor of [
    "actions/checkout@v7.0.1",
    "actions/checkout@main",
    "actions/checkout@3d3c42e",
    "docker://alpine:3.20",
  ]) {
    const r = comUses(t, valor);
    assert.equal(r.status, 1, valor);
    assert.match(r.stdout, /x\.yml,line=2::/, valor);
  }
});

test("guard aceita SHA de 40, digest de imagem e caminho local", (t) => {
  for (const valor of [
    `actions/checkout@${sha} # v7.0.1`,
    `docker://alpine@sha256:${"a".repeat(64)}`,
    "./.github/actions/minha",
  ])
    assert.equal(comUses(t, valor).status, 0, valor);
});

test("guard não fica verde quando não há nada para conferir", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "e128-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  assert.equal(guarda(dir).status, 1);
});

test("os workflows do repositório passam no guard", () => {
  const r = guarda();
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("doctor não acusa o guard nem este teste como script sem registro", () => {
  const r = spawnSync(
    process.execPath,
    [
      join(raiz, "scripts/automation.mjs"),
      "--root",
      raiz,
      "doctor",
      "--static",
    ],
    { encoding: "utf8" },
  );
  const { issues } = JSON.parse(r.stdout);
  assert.deepEqual(
    issues.filter((i) => i.includes("check-actions-pinned")),
    [],
  );
});
