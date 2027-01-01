import { describe, it, expect, vi } from "vitest";
import { tecladoComoBotao } from "../tecladoDeBotao";
import type { KeyboardEvent } from "react";

function evento(key: string, target?: object) {
  const bloco = {};
  return {
    key,
    target: target ?? bloco,
    currentTarget: bloco,
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
  } as unknown as KeyboardEvent<HTMLElement>;
}

describe("tecladoComoBotao (E090)", () => {
  it("abre com Enter", () => {
    const acao = vi.fn();
    const e = evento("Enter");
    tecladoComoBotao(acao)(e);
    expect(acao).toHaveBeenCalledOnce();
    expect(e.preventDefault).toHaveBeenCalled();
  });

  it("abre com Espaço e não deixa a página rolar", () => {
    const acao = vi.fn();
    const e = evento(" ");
    tecladoComoBotao(acao)(e);
    expect(acao).toHaveBeenCalledOnce();
    expect(e.preventDefault).toHaveBeenCalled();
  });

  it("ignora as demais teclas", () => {
    const acao = vi.fn();
    tecladoComoBotao(acao)(evento("Tab"));
    expect(acao).not.toHaveBeenCalled();
  });

  it("Enter num controle de dentro é dele: não abre o bloco nem cancela a tecla", () => {
    const acao = vi.fn();
    const e = evento("Enter", { tagName: "BUTTON" });
    tecladoComoBotao(acao)(e);
    expect(acao).not.toHaveBeenCalled();
    expect(e.preventDefault).not.toHaveBeenCalled();
  });

  it("não deixa o evento vazar para o elemento pai (arraste)", () => {
    const e = evento("Enter");
    tecladoComoBotao(vi.fn())(e);
    expect(e.stopPropagation).toHaveBeenCalled();
  });
});
