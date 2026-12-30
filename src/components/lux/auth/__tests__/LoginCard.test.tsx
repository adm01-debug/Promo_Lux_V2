import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { LoginCard } from "../LoginCard";

vi.mock("../AuthLogo", () => ({ AuthLogo: () => <div data-testid="logo" /> }));
vi.mock("../GoogleLoginButton", () => ({ GoogleLoginButton: () => <button type="button">Google</button> }));
vi.mock("../ForgotPasswordOverlay", () => ({ ForgotPasswordOverlay: () => null }));
vi.mock("framer-motion", () => ({
  motion: new Proxy({}, { get: () => ({ children }: { children?: React.ReactNode }) => <>{children}</> }),
  AnimatePresence: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
}));

const props = {
  email: "", setEmail: vi.fn(), password: "", setPassword: vi.fn(),
  isSubmitting: false, authTab: "login" as const, setAuthTab: vi.fn(),
  showForgotPassword: false, setShowForgotPassword: vi.fn(),
  resetEmail: "", setResetEmail: vi.fn(),
  googleLoading: false, googleHabilitado: false,
  locked: { locked: false, remainingSec: 0 }, rateLimitMsg: null, shakeError: false,
  handleGoogleLogin: vi.fn(), handleEmailLogin: vi.fn(),
  handleEmailSignup: vi.fn(), handleForgotPassword: vi.fn(),
};

describe("LoginCard (E109)", () => {
  // E109: com o cartao em 3D a 200px, o widget montado ao lado ficava atras
  // dele. A pessoa nao conseguia completar a verificacao e o login travava.
  it("mostra a verificacao antirrobo dentro do formulario de entrada", () => {
    render(
      <MemoryRouter>
        <LoginCard {...props} antirrobo={<div data-testid="antirrobo" />} />
      </MemoryRouter>,
    );
    const widget = screen.getByTestId("antirrobo");
    expect(widget.closest("form")).not.toBeNull();
  });

  it("nao quebra quando a verificacao nao esta configurada", () => {
    render(
      <MemoryRouter>
        <LoginCard {...props} antirrobo={null} />
      </MemoryRouter>,
    );
    expect(screen.queryByTestId("antirrobo")).toBeNull();
    expect(screen.getByRole("button", { name: /entrar/i })).toBeTruthy();
  });
});