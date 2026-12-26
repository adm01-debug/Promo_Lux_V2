import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import type { Mock } from "vitest";
import { renderHook } from "@testing-library/react";
import { useKeyboardShortcuts } from "../useKeyboardShortcuts";
import type { View } from "@/hooks/useNavigationHistory";

function dispara(init: KeyboardEventInit) {
  const ev = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init });
  window.dispatchEvent(ev);
  return ev;
}

describe("useKeyboardShortcuts — layout do teclado", () => {
  let onNavigate: Mock<(view: View) => void>;
  let onToggleSidebar: Mock<() => void>;

  beforeEach(() => {
    onNavigate = vi.fn();
    onToggleSidebar = vi.fn();
    renderHook(() => useKeyboardShortcuts({ onNavigate, onToggleSidebar }));
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("Alt+1 navega no Windows/Linux, onde e.key é o próprio dígito", () => {
    dispara({ key: "1", code: "Digit1", altKey: true });
    expect(onNavigate).toHaveBeenCalledWith("dashboard");
  });

  it("Alt+1 navega no macOS, onde Option+1 chega como e.key '¡'", () => {
    dispara({ key: "¡", code: "Digit1", altKey: true });
    expect(onNavigate).toHaveBeenCalledWith("dashboard");
  });

  it("Alt+9 abre o Mapa de Empresas, como promete o doc de funcionalidades", () => {
    dispara({ key: "9", code: "Digit9", altKey: true });
    expect(onNavigate).toHaveBeenCalledWith("map");
  });

  it("Alt+8 continua no Google Maps", () => {
    dispara({ key: "8", code: "Digit8", altKey: true });
    expect(onNavigate).toHaveBeenCalledWith("gmaps");
  });

  it("Alt+, abre as Configurações", () => {
    dispara({ key: ",", code: "Comma", altKey: true });
    expect(onNavigate).toHaveBeenCalledWith("settings");
  });

  it("Alt+D navega no macOS, onde Option+D chega como e.key '∂'", () => {
    dispara({ key: "∂", code: "KeyD", altKey: true });
    expect(onNavigate).toHaveBeenCalledWith("dashboard");
  });

  it("Cmd+B no macOS alterna a barra lateral", () => {
    dispara({ key: "b", code: "KeyB", metaKey: true });
    expect(onToggleSidebar).toHaveBeenCalled();
  });

  it("atalho é ignorado enquanto o usuário digita em um campo", () => {
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();
    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "1", code: "Digit1", altKey: true, bubbles: true, cancelable: true }),
    );
    expect(onNavigate).not.toHaveBeenCalled();
    input.remove();
  });
});

describe("O23-atalho-avancar — Alt+→ avançar no histórico", () => {
  it("chama goForward quando há para onde avançar", () => {
    const onForward = vi.fn();
    renderHook(() => useKeyboardShortcuts({ onNavigate: vi.fn(), onToggleSidebar: vi.fn(), onForward, canGoForward: true }));
    const ev = dispara({ key: "ArrowRight", code: "ArrowRight", altKey: true });
    expect(onForward).toHaveBeenCalledTimes(1);
    expect(ev.defaultPrevented).toBe(true);
  });

  it("não faz nada quando não há histórico à frente", () => {
    const onForward = vi.fn();
    renderHook(() => useKeyboardShortcuts({ onNavigate: vi.fn(), onToggleSidebar: vi.fn(), onForward, canGoForward: false }));
    dispara({ key: "ArrowRight", code: "ArrowRight", altKey: true });
    expect(onForward).not.toHaveBeenCalled();
  });

  it("não intercepta Alt+→ enquanto o usuário digita", () => {
    const onForward = vi.fn();
    renderHook(() => useKeyboardShortcuts({ onNavigate: vi.fn(), onToggleSidebar: vi.fn(), onForward, canGoForward: true }));
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", code: "ArrowRight", altKey: true, bubbles: true, cancelable: true }));
    expect(onForward).not.toHaveBeenCalled();
    input.remove();
  });
});
