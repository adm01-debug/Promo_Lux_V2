import { describe, expect, it } from "vitest";
import {
  NOTIFICATION_PREFS_DEFAULT,
  filtrarPorPreferencia,
  notificacaoPermitida,
} from "../notification-preferences.ts";

// A-058: os avisos que nascem no BANCO (gatilho de enriquecimento e cron de
// tarefas vencidas) nao tinham preferencia nenhuma. Agora tem chave propria,
// switch na tela de Configuracoes e guarda em `public.quer_notificacao`.
function perfis(prefs: Record<string, unknown>) {
  return {
    from: () => ({
      select: () => ({
        // A tabela `public.profiles` tem `id`, nao `user_id`.
        in: (_col: string, ids: string[]) =>
          Promise.resolve({
            data: ids.map((id) => ({
              id,
              notification_prefs: prefs[id] ?? {},
            })),
            error: null,
          }),
      }),
    }),
  };
}

describe("preferencia dos avisos gerados pelo banco", () => {
  it("padrao liga enriquecimento e lembrete de tarefa", () => {
    expect(NOTIFICATION_PREFS_DEFAULT.enrichment_notifs).toBe(true);
    expect(NOTIFICATION_PREFS_DEFAULT.task_notifs).toBe(true);
  });

  it("desligar na tela bloqueia o aviso", () => {
    expect(
      notificacaoPermitida("enrichment", { enrichment_notifs: false }),
    ).toBe(false);
    expect(notificacaoPermitida("task_due", { task_notifs: false })).toBe(
      false,
    );
  });

  it("preferencia ausente herda o padrao (avisa)", () => {
    expect(notificacaoPermitida("enrichment", {})).toBe(true);
    expect(notificacaoPermitida("task_due", null)).toBe(true);
  });

  it("alerta operacional continua sem poder ser silenciado", () => {
    expect(
      notificacaoPermitida("system", {
        enrichment_notifs: false,
        task_notifs: false,
      }),
    ).toBe(true);
  });

  it("filtra destinatarios lendo profiles.id", async () => {
    const out = await filtrarPorPreferencia(
      perfis({
        u1: { enrichment_notifs: false },
        u2: { enrichment_notifs: true },
      }) as never,
      ["u1", "u2"],
      "enrichment",
    );
    expect(out).toEqual(["u2"]);
  });
});
