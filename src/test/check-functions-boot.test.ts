import { execFile } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const script = path.resolve(__dirname, "../../scripts/check-functions-boot.sh");
const limpar: Array<() => void> = [];

afterEach(() => limpar.splice(0).forEach((f) => f()));

/** Sobe um servidor que responde a cada function com o status pedido. */
async function rodar(status: Record<string, number[]>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "functions-"));
  for (const nome of [...Object.keys(status), "_shared"]) {
    fs.mkdirSync(path.join(dir, nome));
    fs.writeFileSync(path.join(dir, nome, "index.ts"), "");
  }
  const servidor = http.createServer((req, res) => {
    const fila = status[req.url!.slice(1)] ?? [500];
    res.writeHead(fila.length > 1 ? fila.shift()! : fila[0]).end();
  });
  await new Promise<void>((ok) => servidor.listen(0, "127.0.0.1", ok));
  limpar.push(() => {
    servidor.close();
    fs.rmSync(dir, { recursive: true });
  });
  const base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  return new Promise<{ codigo: number; saida: string }>((ok) =>
    execFile(
      "bash",
      [script, dir],
      {
        env: {
          ...process.env,
          FUNCTIONS_BASE_URL: base,
          ESPERA_SEGUNDOS: "0",
          NO_PROXY: "127.0.0.1",
          no_proxy: "127.0.0.1",
        },
      },
      (erro, stdout) =>
        ok({ codigo: erro ? Number(erro.code) : 0, saida: stdout }),
    ),
  );
}

describe("check-functions-boot.sh", () => {
  it("passa quando todas respondem, inclusive a que exige login", async () => {
    const r = await rodar({ aberta: [200], fechada: [401] });
    expect(r.saida).toContain("as 2 functions iniciam");
    expect(r.codigo).toBe(0);
  });

  it("falha e diz o nome da que não inicia e da que não foi publicada", async () => {
    const r = await rodar({ boa: [200], quebrada: [503], ausente: [404] });
    expect(r.codigo).toBe(1);
    expect(r.saida).toContain("fora do ar: quebrada (HTTP 503)");
    expect(r.saida).toContain("fora do ar: ausente (HTTP 404)");
    expect(r.saida).toContain("2 de 3 functions");
  });

  it("não acusa falha passageira", async () => {
    const r = await rodar({ lenta: [503, 200] });
    expect(r.codigo).toBe(0);
  });
});
