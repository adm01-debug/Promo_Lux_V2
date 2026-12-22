/**
 * A-006 — o download do CSV de um export so pode ler o caminho canonico da
 * propria linha. `job_exports.file_url` e coluna que o usuario escreve e o
 * download usa a service role (que ignora a RLS do bucket), entao o par
 * "caminho canonico na edge" + "constraint no banco" e o que fecha o buraco.
 * Teste estatico: le o arquivo, nao executa Deno (sem runtime na CI de unidade).
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const RAIZ = join(__dirname, "..", "..");
const edge = readFileSync(join(RAIZ, "export-scrape-job", "index.ts"), "utf8");
const migration = readFileSync(
  join(RAIZ, "..", "migrations", "20261217230400_download_de_export_so_do_proprio_arquivo_a006.sql"),
  "utf8",
);

describe("A-006: download de export so do proprio arquivo", () => {
  it("a edge monta o caminho canonico a partir do usuario da sessao", () => {
    expect(edge).toContain("const caminhoCanonico = `${userId}/${exp.job_id}/${exportId}.csv`");
  });

  it("a edge recusa quando o file_url guardado nao e o canonico", () => {
    expect(edge).toMatch(/if \(path !== caminhoCanonico\)/);
    expect(edge).toContain("Exportacao com caminho inesperado");
  });

  it("o download usa o caminho canonico, nao o file_url cru", () => {
    expect(edge).toContain(".download(caminhoCanonico)");
    expect(edge).not.toContain(".download(path)");
  });

  it("o modo criar sobe o arquivo no mesmo caminho que o modo rebaixar confere", () => {
    expect(edge).toContain("const path = `${userId}/${jobId}/${createdId}.csv`");
  });

  it("a migration prende file_url ao caminho canonico da linha", () => {
    expect(migration).toContain("job_exports_file_url_canonico");
    expect(migration).toContain(
      "file_url = user_id::text || '/' || job_id::text || '/' || id::text || '.csv'",
    );
  });

  it("a policy unica FOR ALL sem WITH CHECK proprio foi desfeita", () => {
    expect(migration).toContain('DROP POLICY IF EXISTS "Users can manage their own exports"');
    expect(migration).toMatch(/CREATE POLICY "Dono atualiza exportacao com caminho canonico"[\s\S]*?WITH CHECK/);
  });
});
