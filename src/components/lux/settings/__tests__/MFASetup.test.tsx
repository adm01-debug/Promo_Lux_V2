import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const mfa = vi.hoisted(() => ({
  factors: [] as Array<{
    id: string;
    type: "totp";
    status: "verified" | "unverified";
    created_at: string;
    updated_at: string;
    friendly_name?: string;
  }>,
  loading: false,
  error: null as string | null,
  enroll: vi.fn(),
  verify: vi.fn(),
  unenroll: vi.fn(),
  listFactors: vi.fn(),
}));

vi.mock("@/hooks/useMFA", () => ({ useMFA: () => mfa }));
vi.mock("@/hooks/use-toast", () => ({ toast: vi.fn() }));

import { MFASetup } from "../MFASetup";

describe("MFASetup usa o hook useMFA", () => {
  beforeEach(() => {
    mfa.factors = [];
    mfa.loading = false;
    mfa.error = null;
    mfa.enroll.mockReset().mockResolvedValue({
      id: "f1",
      type: "totp",
      totp: { qr_code: "data:image/png;base64,xx", secret: "SEGREDO", uri: "" },
    });
    mfa.verify.mockReset().mockResolvedValue(true);
    mfa.unenroll.mockReset().mockResolvedValue(true);
  });

  it("cadastra via enroll() do hook e confirma via verify()", async () => {
    render(<MFASetup />);

    fireEvent.click(screen.getByRole("button", { name: /Configurar MFA/i }));
    await waitFor(() => expect(mfa.enroll).toHaveBeenCalledTimes(1));
    expect(await screen.findByDisplayValue("SEGREDO")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("000000"), {
      target: { value: "123456" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Ativar$/i }));

    await waitFor(() => expect(mfa.verify).toHaveBeenCalledWith("f1", "123456"));
  });

  it("desativa o fator ativo via unenroll() do hook", async () => {
    mfa.factors = [
      {
        id: "f-ativo",
        type: "totp",
        status: "verified",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
    ];
    render(<MFASetup />);

    fireEvent.click(screen.getByRole("button", { name: /Desativar MFA/i }));
    await waitFor(() => expect(mfa.unenroll).toHaveBeenCalledWith("f-ativo"));
  });
});