import { describe, expect, it } from "vitest";
import { filtrarPorPreferencia } from "../notification-preferences.ts";

// Item 54: o relatorio agendado precisa perguntar para a preferencia do dono
// antes de enviar, senao a tela de Configuracoes promete um controle inerte.
function clienteComPrefs(prefs: Record<string, unknown>) {
  return {
    from: () => ({
      select: () => ({
        in: (_col: string, ids: string[]) =>
          Promise.resolve({
            data: ids.map((id) => ({
              // `public.profiles` tem `id`, nao `user_id` (A-058).
              id,
              notification_prefs: prefs[id] ?? {},
            })),
            error: null,
          }),
      }),
    }),
  };
}

describe("relatorio agendado respeita a preferencia do dono", () => {
  it("semanal bloqueia quando o dono desligou weekly_report", async () => {
    const cliente = clienteComPrefs({ u1: { weekly_report: false } });
    const out = await filtrarPorPreferencia(
      cliente as never,
      ["u1"],
      "weekly_report",
    );
    expect(out).toEqual([]);
  });

  it("semanal passa quando o dono ligou weekly_report", async () => {
    const cliente = clienteComPrefs({ u1: { weekly_report: true } });
    const out = await filtrarPorPreferencia(
      cliente as never,
      ["u1"],
      "weekly_report",
    );
    expect(out).toEqual(["u1"]);
  });

  it("relatorio diario e mensal seguem email_notifs", async () => {
    const cliente = clienteComPrefs({ u1: { email_notifs: false } });
    const out = await filtrarPorPreferencia(cliente as never, ["u1"], "email");
    expect(out).toEqual([]);
  });
});
