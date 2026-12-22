import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

/**
 * GUARDA DA TELA DE ALERTAS (A-078).
 *
 * A tela oferece os canais "Notificação Push" e "E-mail" por evento. O canal de
 * e-mail só entrega se a empresa tiver uma conta de e-mail conectada — é por
 * ela que o motor envia. Sem conta, o aviso cai no sino, e a tela precisa dizer
 * isso em vez de prometer e-mail em silêncio.
 */
const pagina = fs.readFileSync(
  path.resolve(__dirname, "../Monitoring.tsx"),
  "utf8",
);

describe("tela de alertas avisa quando o e-mail não tem como sair (A-078)", () => {
  it("consulta se a empresa tem conta de envio", () => {
    expect(pagina).toContain('queryKey: ["contas-de-envio-para-alerta", activeOrgId]');
    expect(pagina).toContain('.eq("reconnect_required", false)');
    expect(pagina).toContain("const semContaDeEnvio =");
  });

  it("mostra o recado nos dois eventos, e só quando falta conta", () => {
    const recados = pagina.match(/\{semContaDeEnvio && \(/g) ?? [];
    expect(recados.length).toBe(2);
    expect(pagina).toContain("Nenhuma conta de e-mail conectada nesta empresa");
  });

  it("os dois canais que o servidor entrega continuam na tela", () => {
    for (const evento of ["job_completed", "job_failed"]) {
      expect(pagina).toContain(`type: '${evento}', method: 'push'`);
      expect(pagina).toContain(`type: '${evento}', method: 'email'`);
    }
  });
});
