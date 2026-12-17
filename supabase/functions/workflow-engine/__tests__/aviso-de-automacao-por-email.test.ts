import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

/**
 * GUARDA DO AVISO DE AUTOMAÇÃO (A-078).
 *
 * A tela de Monitoramento oferece dois canais por evento (sino e e-mail) e
 * grava uma linha em `automation_alerts` para cada um. O servidor lia com
 * `.maybeSingle()` filtrando só por evento: com os dois canais ligados a
 * consulta quebrava com "multiple rows" e o usuário não recebia nem o aviso no
 * sino. E quem escolhia só e-mail nunca recebia nada — o código registrava
 * `alert_channel_sem_transporte` e seguia -- valia para "push" (o rótulo da
 * tela) e para "email".
 */
const execucao = readFileSync(new URL("../execucao.ts", import.meta.url), "utf8");
const indice = readFileSync(new URL("../index.ts", import.meta.url), "utf8");

function blocoDoAlerta(fonte: string, evento: string): string {
  const i = fonte.indexOf(`.eq("event_type", "${evento}")`);
  expect(i, `consulta de ${evento} mudou de lugar`).toBeGreaterThan(-1);
  const inicio = fonte.lastIndexOf('.from("automation_alerts")', i);
  return fonte.slice(inicio, i + 4000);
}

describe("aviso de automação chega pelo canal escolhido (A-078)", () => {
  for (const [nome, fonte, evento] of [
    ["sucesso", execucao, "job_completed"],
    ["falha", indice, "job_failed"],
  ] as const) {
    it(`${nome}: lê todos os canais ligados, não só um`, () => {
      const bloco = blocoDoAlerta(fonte, evento);
      expect(bloco).not.toContain("maybeSingle()");
      expect(bloco).toContain('.eq("is_active", true)');
    });

    it(`${nome}: trata o canal e-mail com transporte de verdade`, () => {
      const bloco = blocoDoAlerta(fonte, evento);
      expect(bloco).toContain('canais.has("email")');
      expect(bloco).toContain("contaDeEnvioDaOrganizacao(");
      expect(bloco).toContain("enviarEmail(");
      expect(bloco).toContain("garantirTokenValido(");
    });

    it(`${nome}: trata o canal push chamando o transporte que existe`, () => {
      const bloco = blocoDoAlerta(fonte, evento);
      expect(bloco).toContain('canais.has("push")');
      expect(bloco).toContain("avisarPorWebPush(");
    });

    it(`${nome}: e-mail que falha cai no sino em vez de sumir`, () => {
      const bloco = blocoDoAlerta(fonte, evento);
      expect(bloco).toContain('if (!canais.has("in_app")) await avisarNoSino();');
    });

    it(`${nome}: o aviso no sino informa a organização`, () => {
      const bloco = blocoDoAlerta(fonte, evento);
      expect(bloco).toContain("organization_id:");
    });
  }

  it("ninguém mais registra 'canal sem transporte' e segue adiante", () => {
    expect(execucao).not.toContain("alert_channel_sem_transporte");
    expect(indice).not.toContain("alert_channel_sem_transporte");
  });
});
