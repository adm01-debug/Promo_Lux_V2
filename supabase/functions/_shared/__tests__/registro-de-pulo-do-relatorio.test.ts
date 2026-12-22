import { describe, expect, it, vi } from "vitest";

import {
  LIMITE_DO_MOTIVO,
  montarLinhaDePulo,
  registrarPuloDoRelatorio,
  type RegistroDePuloClient,
} from "../registro-de-pulo-do-relatorio.ts";

const pulo = {
  reportId: "rel-1",
  userId: "user-1",
  periodStart: "2026-12-10T00:00:00.000Z",
  periodEnd: "2026-12-17T00:00:00.000Z",
  motivo: "Nenhuma conta de e-mail ativa na organizacao",
};

function clienteFake(opcoes: {
  existentes?: Array<{ id: string }>;
  erroDaLeitura?: { message: string } | null;
  erroDoInsert?: { message: string } | null;
  inserts?: Array<Record<string, unknown>>;
}): RegistroDePuloClient {
  return {
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            limit: () =>
              Promise.resolve({
                data: opcoes.existentes ?? [],
                error: opcoes.erroDaLeitura ?? null,
              }),
          }),
        }),
      }),
      insert: (row: Record<string, unknown>) => {
        opcoes.inserts?.push(row);
        return Promise.resolve({ error: opcoes.erroDoInsert ?? null });
      },
    }),
  };
}

describe("registrarPuloDoRelatorio (A-062)", () => {
  it("grava a execucao pulada com o motivo, para a aba mostrar por que nada saiu", async () => {
    const inserts: Array<Record<string, unknown>> = [];
    const ok = await registrarPuloDoRelatorio(clienteFake({ inserts }), pulo);
    expect(ok).toBe(true);
    expect(inserts).toHaveLength(1);
    expect(inserts[0]).toMatchObject({
      report_id: "rel-1",
      user_id: "user-1",
      status: "skipped",
      recipients_count: 0,
      error_message: pulo.motivo,
    });
  });

  it("nao repete a linha quando o periodo ja esta registrado (cron roda a cada 15 min)", async () => {
    const inserts: Array<Record<string, unknown>> = [];
    const ok = await registrarPuloDoRelatorio(
      clienteFake({ existentes: [{ id: "run-1" }], inserts }),
      pulo,
    );
    expect(ok).toBe(false);
    expect(inserts).toHaveLength(0);
  });

  it("nao derruba o lote quando a gravacao falha — so avisa", async () => {
    const avisos: string[] = [];
    const ok = await registrarPuloDoRelatorio(
      clienteFake({ erroDoInsert: { message: "insert recusado" } }),
      pulo,
      (evento) => avisos.push(evento),
    );
    expect(ok).toBe(false);
    expect(avisos).toEqual(["registro_de_pulo_falhou"]);
  });

  it("avisa e nao grava quando nao ha cliente com service_role", async () => {
    const aviso = vi.fn();
    expect(await registrarPuloDoRelatorio(null, pulo, aviso)).toBe(false);
    expect(aviso).toHaveBeenCalledWith("registro_de_pulo_sem_service_role", "rel-1");
  });

  it("corta motivo longo no limite da coluna", () => {
    const linha = montarLinhaDePulo({ ...pulo, motivo: "x".repeat(LIMITE_DO_MOTIVO + 50) });
    expect(String(linha.error_message)).toHaveLength(LIMITE_DO_MOTIVO);
  });
});
