import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { CompanyPagination } from "@/components/lux/CompanyPagination";

describe("CompanyPagination - rotulos acessiveis (etapa 256)", () => {
  it("anuncia as setas e as paginas", () => {
    render(
      <CompanyPagination
        currentPage={3}
        totalPages={5}
        totalItems={50}
        itemsPerPage={10}
        onPageChange={() => {}}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Pagina anterior" }),
    ).toBeDefined();
    expect(
      screen.getByRole("button", { name: "Proxima pagina" }),
    ).toBeDefined();
    expect(
      screen
        .getByRole("button", { name: "Pagina 3, pagina atual" })
        .getAttribute("aria-current"),
    ).toBe("page");
    expect(
      screen.getByRole("button", { name: "Ir para a pagina 4" }),
    ).toBeDefined();
  });
});
