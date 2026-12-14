import { describe, it, expect } from "vitest";
import {
  can, PERMISSION_MATRIX, ROLES, ROLE_LABEL, ENTITIES, ACTIONS,
} from "@/lib/permissions";

describe("matriz de permissoes", () => {
  it("cobre todos os papeis e recursos sem buraco", () => {
    expect(ROLES).toEqual(["admin", "manager", "sdr", "viewer"]);
    for (const role of ROLES) {
      expect(ROLE_LABEL[role]).toBeTruthy();
    }
    for (const entity of ENTITIES) {
      for (const action of ACTIONS) {
        expect(Array.isArray(PERMISSION_MATRIX[entity][action])).toBe(true);
      }
    }
  });

  it("gerente opera os dados de negocio, inclusive excluir", () => {
    for (const entity of ["companies", "stakeholders", "deals", "campaigns", "workflows", "scrape_jobs"] as const) {
      expect(can("manager", entity, "view")).toBe(true);
      expect(can("manager", entity, "create")).toBe(true);
      expect(can("manager", entity, "edit")).toBe(true);
      expect(can("manager", entity, "delete")).toBe(true);
      expect(can("manager", entity, "manage")).toBe(false);
    }
  });

  it("gerente nao administra o workspace", () => {
    expect(can("manager", "integrations", "view")).toBe(false);
    expect(can("manager", "integrations", "edit")).toBe(false);
    expect(can("manager", "members", "edit")).toBe(false);
    expect(can("manager", "members", "delete")).toBe(false);
    expect(can("manager", "invites", "create")).toBe(false);
    expect(can("manager", "audit_logs", "view")).toBe(true);
  });

  it("sdr continua sem excluir e sem ver audit logs", () => {
    expect(can("sdr", "companies", "delete")).toBe(false);
    expect(can("sdr", "audit_logs", "view")).toBe(false);
    expect(can("sdr", "companies", "edit")).toBe(true);
  });

  it("viewer continua somente-leitura", () => {
    expect(can("viewer", "companies", "view")).toBe(true);
    expect(can("viewer", "companies", "create")).toBe(false);
  });

  it("admin mantem controle total", () => {
    for (const entity of ENTITIES) {
      expect(can("admin", entity, "view")).toBe(true);
    }
  });
});