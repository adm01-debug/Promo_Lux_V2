import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

vi.mock("@/integrations/supabase/withOrg", () => {
  const consulta = () => {
    const alvo: Record<string, unknown> = {
      then: (ok: (v: unknown) => unknown) =>
        Promise.resolve({ data: null, error: null }).then(ok),
    };
    for (const m of [
      "select",
      "eq",
      "is",
      "in",
      "order",
      "limit",
      "maybeSingle",
    ])
      alvo[m] = () => alvo;
    return alvo;
  };
  return { db: { from: consulta }, getActiveOrgId: () => "org-teste" };
});

import { ContactHistory } from "../ContactHistory";

// O cache do app é limpo ao sair; um cache à parte guardaria o histórico de uma
// pessoa para quem entrasse depois no mesmo navegador.
it("guarda o histórico no cache do app quando existe um", async () => {
  const doApp = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={doApp}>
      <ContactHistory stakeholderId="s1" email="Maria@Acme.test" aberto />
    </QueryClientProvider>,
  );
  expect(await screen.findByText(/Sem eventos registrados/)).toBeTruthy();
  expect(
    doApp
      .getQueryCache()
      .find({
        queryKey: ["contact-timeline", "s1", "maria@acme.test", "org-teste"],
      }),
  ).toBeDefined();
});
