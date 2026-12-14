import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { BoasVindasMembro, ABRIR_ONBOARDING_KEY } from "../BoasVindasMembro";

const estado = vi.hoisted(() => ({
  userId: "u-1" as string | null,
  activeOrgId: "org-1" as string | null,
  nomeOrg: "Promo Brindes",
  papel: "sdr" as "admin" | "manager" | "sdr" | "viewer",
}));

vi.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({ user: estado.userId ? { id: estado.userId } : null }),
}));

vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({
    activeOrgId: estado.activeOrgId,
    activeOrg: estado.activeOrgId
      ? {
          organization_id: estado.activeOrgId,
          role: estado.papel,
          organizations: { id: estado.activeOrgId, name: estado.nomeOrg, slug: "promo", owner_id: "o-1" },
        }
      : null,
  }),
}));

beforeEach(() => {
  localStorage.clear();
  estado.userId = "u-1";
  estado.activeOrgId = "org-1";
  estado.papel = "sdr";
});

describe("BoasVindasMembro (onboarding pós-aceite)", () => {
  it("não abre quando não há marca de convite aceito", () => {
    render(<BoasVindasMembro onNavigate={vi.fn()} />);
    expect(screen.queryByText(/Bem-vindo à Promo Brindes/)).toBeNull();
  });

  it("abre após o convite aceito e apresenta a organização e o papel", () => {
    localStorage.setItem(ABRIR_ONBOARDING_KEY, "true");
    render(<BoasVindasMembro onNavigate={vi.fn()} />);
    expect(screen.getByText(/Bem-vindo à Promo Brindes/)).toBeTruthy();
    expect(screen.getByText(/Você entrou como/)).toBeTruthy();
    expect(screen.getByText("operador")).toBeTruthy();
  });

  it("mostra o convite de time somente para admin", () => {
    localStorage.setItem(ABRIR_ONBOARDING_KEY, "true");
    estado.papel = "admin";
    render(<BoasVindasMembro onNavigate={vi.fn()} />);
    expect(screen.getByText("Convide seu time")).toBeTruthy();
  });

  it("encaminha para empresas, apaga a marca e grava a dispensa", () => {
    localStorage.setItem(ABRIR_ONBOARDING_KEY, "true");
    const onNavigate = vi.fn();
    render(<BoasVindasMembro onNavigate={onNavigate} />);

    fireEvent.click(screen.getByRole("button", { name: /Explorar empresas/i }));

    expect(onNavigate).toHaveBeenCalledWith("companies");
    expect(localStorage.getItem(ABRIR_ONBOARDING_KEY)).toBeNull();
    expect(localStorage.getItem("lux:boas-vindas-membro:u-1:org-1")).toBe("true");
  });

  it("não reabre para quem já dispensou — e limpa a marca órfã", () => {
    localStorage.setItem(ABRIR_ONBOARDING_KEY, "true");
    localStorage.setItem("lux:boas-vindas-membro:u-1:org-1", "true");
    render(<BoasVindasMembro onNavigate={vi.fn()} />);
    expect(screen.queryByText(/Bem-vindo à Promo Brindes/)).toBeNull();
    expect(localStorage.getItem(ABRIR_ONBOARDING_KEY)).toBeNull();
  });

  it("mostra o guia de novo ao entrar em outra organização", () => {
    localStorage.setItem(ABRIR_ONBOARDING_KEY, "true");
    localStorage.setItem("lux:boas-vindas-membro:u-1:org-Anterior", "true");
    render(<BoasVindasMembro onNavigate={vi.fn()} />);
    expect(screen.getByText(/Bem-vindo à Promo Brindes/)).toBeTruthy();
  });
});