// Etapa 143: o teto de destinatarios anunciado no formulario tem de valer.
// A edge function corta em `MAX_RECIPIENTS = 20`; o formulario aceitava 21+ e o
// excedente era descartado no envio, sem nenhum aviso.
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ConfirmarRecusando } from "@/test/confirmarAceitando";

vi.mock("@/hooks/useScheduledReports", () => ({
  useScheduledReports: () => ({
    data: [],
    isLoading: false,
    error: null,
    refetch: vi.fn(),
    runs: { data: [] },
    create: { mutate: vi.fn(), isPending: false, variables: undefined },
    update: { mutate: vi.fn(), isPending: false, variables: undefined },
    toggleActive: { mutate: vi.fn() },
    remove: { mutate: vi.fn() },
    sendNow: { mutate: vi.fn(), isPending: false, variables: undefined },
  }),
}));

const { ScheduledReportsTab } = await import("../analytics/ScheduledReportsTab");

const vinteUm = Array.from({ length: 21 }, (_, i) => `p${i + 1}@empresa.com`).join(", ");

function abrirFormulario() {
  render(
    <ConfirmarRecusando>
      <ScheduledReportsTab />
    </ConfirmarRecusando>,
  );
  fireEvent.click(screen.getByRole("button", { name: /Novo relatório/i }));
  fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Resumo" } });
  return screen.getByLabelText("Destinatários");
}

describe("ScheduledReportsTab — teto de destinatários", () => {
  it("avisa e bloqueia o agendamento com mais de 20 destinatários", () => {
    const campo = abrirFormulario();
    fireEvent.change(campo, { target: { value: vinteUm } });

    expect(screen.getByText(/você informou 21, remova 1/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Agendar/i })).toBeDisabled();
  });

  it("libera o agendamento com 20 destinatários", () => {
    const campo = abrirFormulario();
    const vinte = Array.from({ length: 20 }, (_, i) => `p${i + 1}@empresa.com`).join(", ");
    fireEvent.change(campo, { target: { value: vinte } });

    expect(screen.queryByText(/você informou/i)).toBeNull();
    expect(screen.getByRole("button", { name: /Agendar/i })).not.toBeDisabled();
  });
});
