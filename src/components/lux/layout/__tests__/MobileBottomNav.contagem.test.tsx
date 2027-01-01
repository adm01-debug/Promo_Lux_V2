import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen } from "@testing-library/react";

const { estado } = vi.hoisted(() => ({
  estado: {
    contagem: vi.fn((_cb?: (indisponivel: boolean) => void) => 0),
  },
}));

vi.mock("@/hooks/useNotificationCount", () => ({
  useNotificationCount: (cb?: (indisponivel: boolean) => void) => estado.contagem(cb),
}));
vi.mock("@/hooks/useNavigationHistory", () => ({}));

import { MobileBottomNav } from "../MobileBottomNav";

const montar = () =>
  render(<MobileBottomNav activeView="dashboard" onNavigate={vi.fn()} onOpenMenu={vi.fn()} />);

describe("MobileBottomNav usa a mesma contagem do sino (E393)", () => {
  beforeEach(() => {
    estado.contagem = vi.fn(() => 0);
  });

  it("com 0 não lidas não mostra badge", () => {
    montar();
    expect(estado.contagem).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("9+")).toBeNull();
  });

  it("com 193 não lidas mostra 9+ (não 100 nem 99)", () => {
    estado.contagem = vi.fn(() => 193);
    montar();
    expect(screen.getByText("9+")).toBeTruthy();
  });

  it("quando a contagem falha o badge some e o rótulo avisa indisponível", async () => {
    let reportar: ((indisponivel: boolean) => void) | undefined;
    estado.contagem = vi.fn((cb?: (indisponivel: boolean) => void) => {
      reportar = cb;
      return 7;
    });
    montar();
    expect(screen.getByText("7")).toBeTruthy();
    await act(async () => reportar!(true));
    expect(screen.queryByText("7")).toBeNull();
    expect(screen.getByLabelText("Home (contagem de notificacoes indisponivel)")).toBeTruthy();
    await act(async () => reportar!(false));
    expect(screen.getByText("7")).toBeTruthy();
  });
});
