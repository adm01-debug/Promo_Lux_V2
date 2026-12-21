import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement, type ReactNode } from "react";

/**
 * Gap H16 — o registro manual de consentimento precisa gravar a prova do
 * art. 8º da LGPD de forma canônica: e-mail normalizado (senão o mesmo titular
 * vira dois), origem "manual" e autor identificado. E, se a RLS barrar a
 * escrita, o PostgREST devolve sucesso com zero linhas — o hook precisa virar
 * erro em vez de anunciar "registrado" (mesmo motivo do write-guard).
 */

const { dbMock, supabaseMock, estado, inserts } = vi.hoisted(() => {
  const inserts: Record<string, unknown>[] = [];
  const estado = { linhas: [{ id: "novo-id" }] as { id: string }[] };

  const dbMock = {
    from: () => {
      const b: Record<string, unknown> = {};
      b.insert = (values: Record<string, unknown>) => {
        inserts.push(values);
        return b;
      };
      b.select = () => b;
      b.then = (ok: (v: unknown) => unknown) => Promise.resolve({ data: estado.linhas, error: null }).then(ok);
      return b;
    },
  };

  const supabaseMock = { from: () => dbMock.from() };

  return { dbMock, supabaseMock, estado, inserts };
});

vi.mock("@/integrations/supabase/withOrg", () => ({ db: dbMock }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: supabaseMock }));
vi.mock("@/contexts/auth-context", () => ({ useAuth: () => ({ user: { id: "user-1" } }) }));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1", activeOrg: { role: "manager" } }),
}));

import { useRegistrarConsentimento } from "../useConsentimento";

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: new QueryClient({ defaultOptions: { mutations: { retry: false } } }) }, children);

describe("useRegistrarConsentimento", () => {
  beforeEach(() => {
    inserts.length = 0;
    estado.linhas = [{ id: "novo-id" }];
  });

  it("grava evento canônico: e-mail normalizado, origem manual e autor", async () => {
    const { result } = renderHook(() => useRegistrarConsentimento("company-9"), { wrapper });
    await result.current.mutateAsync({
      email: "  Maria.Silva@Empresa.COM ",
      finalidade: "marketing_email",
      status: "revogado",
    });

    expect(inserts).toHaveLength(1);
    expect(inserts[0]).toMatchObject({
      subject_email: "maria.silva@empresa.com",
      finalidade: "marketing_email",
      status: "revogado",
      base_legal: "consentimento",
      origem: "manual",
      company_id: "company-9",
      created_by: "user-1",
    });
  });

  it("escrita barrada pela RLS (zero linhas) vira erro, não sucesso silencioso", async () => {
    estado.linhas = [];
    const { result } = renderHook(() => useRegistrarConsentimento("company-9"), { wrapper });

    await expect(
      result.current.mutateAsync({ email: "a@b.com", finalidade: "analytics", status: "concedido" }),
    ).rejects.toThrow(/gestores/i);

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
