import { describe, it, expect, vi, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";
import {
  pedirAcaoDeAtalho,
  acaoDeAtalhoPendente,
  limparAcaoDeAtalho,
  useAcaoDeAtalho,
} from "@/lib/acaoDeAtalho";

afterEach(() => limparAcaoDeAtalho());

describe("acaoDeAtalho (A-090)", () => {
  it("a tela que monta depois da navegação ainda recebe o pedido", () => {
    const executar = vi.fn();
    pedirAcaoDeAtalho({ view: "workflows", acao: "novo" });

    renderHook(() => useAcaoDeAtalho("workflows", "novo", executar));

    expect(executar).toHaveBeenCalledOnce();
    expect(acaoDeAtalhoPendente()).toBeNull();
  });

  it("a tela já montada recebe o pedido pelo evento", () => {
    const executar = vi.fn();
    renderHook(() => useAcaoDeAtalho("companies", "abrir", executar));

    pedirAcaoDeAtalho({
      view: "companies",
      acao: "abrir",
      dados: { id: "emp-1" },
    });

    expect(executar).toHaveBeenCalledWith({ id: "emp-1" });
  });

  it("pedido de outra tela ou de outra ação é ignorado", () => {
    const executar = vi.fn();
    renderHook(() => useAcaoDeAtalho("workflows", "novo", executar));

    pedirAcaoDeAtalho({ view: "campaigns", acao: "novo" });
    pedirAcaoDeAtalho({ view: "workflows", acao: "abrir" });

    expect(executar).not.toHaveBeenCalled();
    expect(acaoDeAtalhoPendente()).toEqual({
      view: "workflows",
      acao: "abrir",
    });
  });

  it("o pedido é atendido uma única vez, mesmo remontando a tela", () => {
    const executar = vi.fn();
    pedirAcaoDeAtalho({ view: "gmaps", acao: "novo" });

    const primeira = renderHook(() =>
      useAcaoDeAtalho("gmaps", "novo", executar),
    );
    primeira.unmount();
    renderHook(() => useAcaoDeAtalho("gmaps", "novo", executar));

    expect(executar).toHaveBeenCalledOnce();
  });
});
