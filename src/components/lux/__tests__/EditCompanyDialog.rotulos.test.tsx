import type { ReactNode } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: vi.fn(), dismiss: vi.fn(), toasts: [] }),
}));
vi.mock("@/hooks/unsaved-changes-context", () => ({
  useUnsavedChanges: () => ({
    setHasUnsavedChanges: vi.fn(),
    confirmNavigation: (cb: () => void) => cb(),
    hasUnsavedChanges: false,
  }),
}));
vi.mock("@/integrations/supabase/withOrg", () => ({
  db: { from: () => ({}) },
  getActiveOrgId: () => "org-1",
  OrgMismatchError: class OrgMismatchError extends Error {},
}));
vi.mock("@/components/lux/map/MapMarkerIcons", () => ({
  geocodeLocation: vi.fn().mockResolvedValue(null),
}));

import { EditCompanyDialog } from "@/components/lux/EditCompanyDialog";

const empresa = {
  id: "emp-1",
  name: "Acme",
  cnpj: "00.000.000/0001-00",
  sector: "Indústria",
  location: "São Paulo",
  email: "contato@acme.com",
  phone: "11999999999",
  website: "https://acme.com",
  linkedin_url: "https://linkedin.com/company/acme",
  instagram_url: "https://instagram.com/acme",
  employees: "50",
  revenue: "1000000",
  description: "Fabricante",
  organization_id: "org-1",
  visibility: "org",
};

function Wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

// Cada campo do diálogo precisa ter nome acessível: o rótulo visível tem de
// estar ligado ao controle (Label htmlFor + id), senão o leitor de tela
// anuncia apenas "caixa de edição".
const ROTULOS = [
  "Nome *",
  "CNPJ",
  "Setor",
  "Localização",
  "Email",
  "Telefone",
  "Website",
  "LinkedIn",
  "Instagram",
  "Funcionários",
  "Faturamento",
  "Visibilidade",
  "Descrição",
];

describe("EditCompanyDialog — rótulos acessíveis", () => {
  it.each(ROTULOS)("campo %s tem nome acessível", (rotulo) => {
    render(
      <Wrapper>
        <EditCompanyDialog company={empresa} open onOpenChange={vi.fn()} />
      </Wrapper>,
    );
    expect(screen.getByLabelText(rotulo)).toBeInTheDocument();
  });
});
