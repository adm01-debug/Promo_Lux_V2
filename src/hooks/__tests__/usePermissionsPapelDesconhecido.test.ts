import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";

/**
 * Etapa 259: enquanto nao sabemos se o usuario tem organizacao, o papel e
 * desconhecido - e desconhecido NAO e administrador. Antes, !activeOrgId
 * devolvia "admin" na hora, entao qualquer usuario via o menu de administracao
 * nos primeiros instantes.
 */
const estado = vi.hoisted(() => ({
  orgsPendentes: false,
  orgsComErro: false,
  activeOrgId: null as string | null,
  members: undefined as { user_id: string; role: string }[] | undefined,
}));

vi.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({ user: { id: "u1" } }),
}));

vi.mock("@/hooks/useOrganizations", () => ({
  useActiveOrganization: () => ({
    activeOrgId: estado.activeOrgId,
    activeOrg: null,
    setActive: () => {},
  }),
  useOrgMembers: () => ({ data: estado.members }),
  useMyOrganizations: () => ({
    isPending: estado.orgsPendentes,
    isError: estado.orgsComErro,
  }),
}));

vi.mock("@/hooks/useRolePermissions", () => ({
  useRolePermissions: () => ({ byKey: new Map() }),
}));

import { usePermissions } from "../usePermissions";

describe("usePermissions - papel desconhecido nao e administrador", () => {
  beforeEach(() => {
    estado.orgsPendentes = false;
    estado.orgsComErro = false;
    estado.activeOrgId = null;
    estado.members = undefined;
  });

  it("enquanto as organizacoes carregam, nao se declara admin", () => {
    estado.orgsPendentes = true;
    const { result } = renderHook(() => usePermissions());
    expect(result.current.papelConhecido).toBe(false);
    expect(result.current.isAdmin).toBe(false);
    expect(result.current.role).toBeNull();
  });

  it("se a busca falhou, nao se declara admin", () => {
    estado.orgsComErro = true;
    const { result } = renderHook(() => usePermissions());
    expect(result.current.papelConhecido).toBe(false);
    expect(result.current.isAdmin).toBe(false);
  });

  it("resolve para admin quando o escopo pessoal e confirmado", () => {
    estado.orgsPendentes = false;
    const { result } = renderHook(() => usePermissions());
    expect(result.current.papelConhecido).toBe(true);
    expect(result.current.role).toBe("admin");
    expect(result.current.isAdmin).toBe(true);
  });

  it("com organizacao ativa e vinculo carregado, usa o papel real", () => {
    estado.activeOrgId = "org-1";
    estado.members = [{ user_id: "u1", role: "viewer" }];
    const { result } = renderHook(() => usePermissions());
    expect(result.current.papelConhecido).toBe(true);
    expect(result.current.role).toBe("viewer");
    expect(result.current.isAdmin).toBe(false);
    expect(result.current.can("companies", "delete")).toBe(false);
  });

  it("expõe a hierarquia de papeis: manager administra como gestor, sdr e viewer nao", () => {
    estado.activeOrgId = "org-1";
    for (const [papel, esperado] of [
      ["admin", { isManager: true, isSDR: false, isViewer: false }],
      ["manager", { isManager: true, isSDR: false, isViewer: false }],
      ["sdr", { isManager: false, isSDR: true, isViewer: false }],
      ["viewer", { isManager: false, isSDR: false, isViewer: true }],
    ] as const) {
      estado.members = [{ user_id: "u1", role: papel }];
      const { result } = renderHook(() => usePermissions());
      expect(result.current.isManager).toBe(esperado.isManager);
      expect(result.current.isSDR).toBe(esperado.isSDR);
      expect(result.current.isViewer).toBe(esperado.isViewer);
    }
  });

  it("nao se declara gestor enquanto o papel nao e conhecido", () => {
    estado.activeOrgId = "org-1";
    estado.members = undefined;
    const { result } = renderHook(() => usePermissions());
    expect(result.current.papelConhecido).toBe(false);
    expect(result.current.isManager).toBe(false);
    expect(result.current.isSDR).toBe(false);
    expect(result.current.isViewer).toBe(false);
  });

  it("com organizacao ativa e vinculos ainda carregando, nao se declara admin", () => {
    estado.activeOrgId = "org-1";
    estado.members = undefined;
    const { result } = renderHook(() => usePermissions());
    expect(result.current.papelConhecido).toBe(false);
    expect(result.current.isAdmin).toBe(false);
  });
});
