import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  NOTIFICATION_PREFS_DEFAULT,
  filtrarPorPreferencia,
  notificacaoPermitida,
} from "../notification-preferences.ts";

Deno.test("tipo sem preferencia nunca e silenciado (alerta operacional)", () => {
  assertEquals(notificacaoPermitida("system", { signal_notifs: false }), true);
  assertEquals(notificacaoPermitida("qualquer_coisa", null), true);
});

Deno.test("preferencia desligada bloqueia o tipo correspondente", () => {
  assertEquals(notificacaoPermitida("signal", { signal_notifs: false }), false);
  assertEquals(notificacaoPermitida("scrape", { scrape_notifs: true }), true);
  assertEquals(notificacaoPermitida("weekly_report", {}), false);
});

Deno.test("avisos do banco tem preferencia propria (A-058)", () => {
  assertEquals(notificacaoPermitida("enrichment", { enrichment_notifs: false }), false);
  assertEquals(notificacaoPermitida("enrichment", {}), true);
  assertEquals(notificacaoPermitida("task_due", { task_notifs: false }), false);
  assertEquals(notificacaoPermitida("task_due", {}), true);
});

Deno.test("preferencia ausente herda o padrao", () => {
  assertEquals(notificacaoPermitida("signal", null), NOTIFICATION_PREFS_DEFAULT.signal_notifs);
  assertEquals(notificacaoPermitida("signal", { outra: 1 }), true);
});

Deno.test("filtro mantem quem aceita e remove quem desligou", async () => {
  const fake = {
    from: () => ({
      select: () => ({
        in: (_col: string, ids: string[]) =>
          Promise.resolve({
            data: ids.map((id) => ({
              // `public.profiles` tem `id`, nao `user_id` (A-058).
              id,
              notification_prefs: id === "u1" ? { signal_notifs: false } : {},
            })),
            error: null,
          }),
      }),
    }),
  };
  const out = await filtrarPorPreferencia(fake as never, ["u1", "u2"], "signal");
  assertEquals(out, ["u2"]);
});

Deno.test("erro de leitura nao silencia ninguem", async () => {
  const fake = {
    from: () => ({
      select: () => ({
        in: () => Promise.resolve({ data: null, error: { message: "boom" } }),
      }),
    }),
  };
  const out = await filtrarPorPreferencia(fake as never, ["u1"], "signal");
  assertEquals(out, ["u1"]);
});
