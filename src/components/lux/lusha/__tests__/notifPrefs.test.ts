import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { DEFAULT_NOTIF_PREFS, NOTIF_PREFS_KEY, gravarNotifPrefs, lerNotifPrefs } from "@/components/lux/lusha/notifPrefs";

describe("preferências de notificação da Lusha (E112)", () => {
  beforeEach(() => { localStorage.clear(); });
  afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); });

  it("sem nada gravado devolve o padrão", () => {
    expect(lerNotifPrefs()).toEqual(DEFAULT_NOTIF_PREFS);
  });

  it("grava e relê o que foi alterado", () => {
    gravarNotifPrefs({ ...DEFAULT_NOTIF_PREFS, notifyOnFailure: false, thresholdMs: 45_000 });
    const lido = lerNotifPrefs();
    expect(lido.notifyOnFailure).toBe(false);
    expect(lido.thresholdMs).toBe(45_000);
    expect(lido.nativeEnabled).toBe(DEFAULT_NOTIF_PREFS.nativeEnabled);
  });

  it("valor corrompido no storage volta ao padrão sem quebrar a tela", () => {
    localStorage.setItem(NOTIF_PREFS_KEY, "{nao-e-json");
    expect(lerNotifPrefs()).toEqual(DEFAULT_NOTIF_PREFS);
  });
});
