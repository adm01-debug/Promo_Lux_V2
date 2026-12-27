import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OracleSearchCard } from "@/components/lux/lusha/OracleSearchCard";
import { OraclePushCard } from "@/components/lux/lusha/OraclePushCard";
import { TooltipProvider } from "@/components/ui/tooltip";

function renderFunil(el: React.ReactElement) {
  return render(<TooltipProvider>{el}</TooltipProvider>);
}

function propsBusca(over: Partial<Parameters<typeof OracleSearchCard>[0]> = {}) {
  return {
    companyName: "Ambev",
    onCompanyNameChange: vi.fn(),
    selectedDepts: new Set<string>(["Compras"]),
    onToggleDept: vi.fn(),
    onSearch: vi.fn(),
    canSearch: true,
    isSearching: false,
    pendingCount: 0,
    onEnrichAll: vi.fn(),
    isEnriching: false,
    ...over,
  };
}

describe("OracleSearchCard (E111)", () => {
  it("dispara a busca e edita o nome da empresa", async () => {
    const props = propsBusca();
    const user = userEvent.setup();
    render(<OracleSearchCard {...props} />);

    await user.type(screen.getByLabelText("Empresa"), "x");
    await user.click(screen.getByRole("button", { name: /buscar decisores/i }));

    expect(props.onCompanyNameChange).toHaveBeenCalled();
    expect(props.onSearch).toHaveBeenCalledTimes(1);
  });

  it("so mostra o botao de enriquecer quando ha pendente", () => {
    const { rerender } = render(<OracleSearchCard {...propsBusca()} />);
    expect(screen.queryByRole("button", { name: /enriquecer/i })).toBeNull();

    rerender(<OracleSearchCard {...propsBusca({ pendingCount: 4 })} />);
    expect(
      screen.getByRole("button", { name: /enriquecer 4 pendente/i }),
    ).toBeInTheDocument();
  });

  it("busca desabilitada nao chama a busca", async () => {
    const props = propsBusca({ canSearch: false, companyName: "" });
    const user = userEvent.setup();
    render(<OracleSearchCard {...props} />);
    await user.click(screen.getByRole("button", { name: /buscar decisores/i }));
    expect(props.onSearch).not.toHaveBeenCalled();
  });
});

function propsFunil(over: Partial<Parameters<typeof OraclePushCard>[0]> = {}) {
  return {
    crmCompanyId: "",
    onCrmCompanyIdChange: vi.fn(),
    enrichedCount: 3,
    onPushAll: vi.fn(),
    isPushing: false,
    contactCount: 3,
    onPull: vi.fn(),
    isPulling: false,
    crmPronto: true,
    ...over,
  };
}

describe("OraclePushCard (E111)", () => {
  it("mostra a contagem e envia ao funil", async () => {
    const props = propsFunil();
    const user = userEvent.setup();
    renderFunil(<OraclePushCard {...props} />);

    await user.click(screen.getByRole("button", { name: /enviar 3 ao funil/i }));
    await user.click(screen.getByRole("button", { name: /conferir no funil/i }));

    expect(props.onPushAll).toHaveBeenCalledTimes(1);
    expect(props.onPull).toHaveBeenCalledTimes(1);
  });

  it("sem organizacao o envio fica bloqueado", () => {
    renderFunil(<OraclePushCard {...propsFunil({ crmPronto: false })} />);
    expect(screen.getByRole("button", { name: /enviar 3 ao funil/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /conferir no funil/i })).toBeDisabled();
  });

  it("sem contato enriquecido nao mostra o envio", () => {
    renderFunil(<OraclePushCard {...propsFunil({ enrichedCount: 0, contactCount: 0 })} />);
    expect(screen.queryByRole("button", { name: /enviar/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /conferir no funil/i })).toBeNull();
  });
});