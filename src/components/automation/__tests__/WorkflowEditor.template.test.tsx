import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { WorkflowEditor } from "../WorkflowEditor";
import { configDoPassoDeEmail } from "../email-step-template";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => ({ select: vi.fn(() => ({ data: [], error: null })) })),
  },
}));

vi.mock("@/hooks/useEmailTemplates", () => ({
  useEmailTemplates: () => ({
    data: [
      {
        id: "t1",
        name: "Prospeccao - primeiro contato",
        subject: "Brindes para {{empresa}}",
        body: "Oi {{contato}}, tudo bem?",
        usage_count: 3,
      },
    ],
  }),
  markEmailTemplateUsed: vi.fn(),
}));

function abrirConfigDoPasso(rotulo: string) {
  const linha = screen
    .getByDisplayValue(rotulo)
    .closest("div.rounded-md") as HTMLElement;
  fireEvent.click(linha.querySelector("button") as HTMLElement);
}

describe("WorkflowEditor - template no passo de e-mail", () => {
  it("copia assunto e corpo do template e guarda a referencia", () => {
    const config = configDoPassoDeEmail({
      id: "t1",
      name: "Prospeccao",
      subject: "Brindes para {{empresa}}",
      body: "Oi {{contato}}",
    });

    expect(config).toEqual({
      subject: "Brindes para {{empresa}}",
      body: "Oi {{contato}}",
      template_id: "t1",
      template_name: "Prospeccao",
    });
  });

  it("usa a primeira etapa da sequencia quando o template nao tem assunto/corpo", () => {
    const config = configDoPassoDeEmail(
      { id: "t2", name: "Sequencia", subject: null, body: null },
      [
        {
          id: "s1",
          type: "email",
          label: "",
          subject: "Etapa 1",
          body: "Texto 1",
        },
      ],
    );

    expect(config).toEqual({
      subject: "Etapa 1",
      body: "Texto 1",
      template_id: "t2",
      template_name: "Sequencia",
    });
  });

  it("mostra a biblioteca de templates dentro da configuracao do passo de e-mail", () => {
    render(
      <WorkflowEditor
        initialSteps={[
          {
            id: "s1",
            type: "email",
            label: "Enviar primeiro contato",
            config: {},
          },
        ]}
        onSave={vi.fn()}
      />,
    );

    abrirConfigDoPasso("Enviar primeiro contato");

    expect(screen.getByText(/usar template da biblioteca/i)).toBeTruthy();
  });
});
