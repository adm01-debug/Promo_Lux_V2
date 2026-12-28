import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AvisoSemCnpj } from "../AvisoSemCnpj";

const CNPJ_OK = "11222333000181";

describe("AvisoSemCnpj (E101)", () => {
  it("explica a consequencia de ficar sem CNPJ e oferece o atalho", () => {
    render(<AvisoSemCnpj companyName="Acme" onSalvar={vi.fn()} />);
    expect(screen.getByRole("status")).toHaveTextContent(/Acme está sem CNPJ/i);
    expect(screen.getByRole("status")).toHaveTextContent(/rodízio de carteira/i);
    expect(screen.getByRole("button", { name: /Informar CNPJ/i })).toBeInTheDocument();
  });

  it("so libera o envio com 14 digitos digitados", async () => {
    const onSalvar = vi.fn().mockResolvedValue(undefined);
    render(<AvisoSemCnpj companyName="Acme" onSalvar={onSalvar} />);
    await userEvent.click(screen.getByRole("button", { name: /Informar CNPJ/i }));

    const salvar = screen.getByRole("button", { name: /Salvar e enriquecer/i });
    expect(salvar).toBeDisabled();

    await userEvent.type(screen.getByLabelText(/CNPJ de Acme/i), "11222333000181");
    expect(salvar).toBeEnabled();
  });

  it("entrega o CNPJ sem pontuacao", async () => {
    const onSalvar = vi.fn().mockResolvedValue(undefined);
    render(<AvisoSemCnpj companyName="Acme" onSalvar={onSalvar} />);
    await userEvent.click(screen.getByRole("button", { name: /Informar CNPJ/i }));
    await userEvent.type(screen.getByLabelText(/CNPJ de Acme/i), "11.222.333/0001-81");
    await userEvent.click(screen.getByRole("button", { name: /Salvar e enriquecer/i }));

    await waitFor(() => expect(onSalvar).toHaveBeenCalledWith(CNPJ_OK));
  });

  it("recusa CNPJ com digito verificador errado e nao salva", async () => {
    const onSalvar = vi.fn();
    render(<AvisoSemCnpj companyName="Acme" onSalvar={onSalvar} />);
    await userEvent.click(screen.getByRole("button", { name: /Informar CNPJ/i }));
    await userEvent.type(screen.getByLabelText(/CNPJ de Acme/i), "11222333000180");
    await userEvent.click(screen.getByRole("button", { name: /Salvar e enriquecer/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/não é válido/i);
    expect(onSalvar).not.toHaveBeenCalled();
  });

  it("mostra o erro devolvido pela gravacao sem fechar o campo", async () => {
    const onSalvar = vi.fn().mockRejectedValue(new Error("Sem permissão para alterar esta empresa"));
    render(<AvisoSemCnpj companyName="Acme" onSalvar={onSalvar} />);
    await userEvent.click(screen.getByRole("button", { name: /Informar CNPJ/i }));
    await userEvent.type(screen.getByLabelText(/CNPJ de Acme/i), CNPJ_OK);
    await userEvent.click(screen.getByRole("button", { name: /Salvar e enriquecer/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/Sem permissão/i);
    expect(screen.getByLabelText(/CNPJ de Acme/i)).toBeInTheDocument();
  });
});