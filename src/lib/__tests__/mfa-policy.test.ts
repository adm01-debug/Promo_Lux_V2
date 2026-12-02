import { describe, it, expect } from "vitest";
import {
  ADMIN_MFA_POLICY_OFF,
  adminMfaEnrollmentRequired,
  hasVerifiedTotpFactor,
  parseAdminMfaPolicy,
} from "../mfa-policy";

describe("parseAdminMfaPolicy", () => {
  it("lê a resposta da RPC", () => {
    expect(parseAdminMfaPolicy({ enforced: true, is_admin: true, enrollment_required: true })).toEqual({
      enforced: true,
      isAdmin: true,
    });
  });

  it("trata resposta ausente ou inválida como política desligada", () => {
    for (const entrada of [null, undefined, "ok", 1, []]) {
      expect(parseAdminMfaPolicy(entrada)).toEqual(ADMIN_MFA_POLICY_OFF);
    }
  });

  it("não aceita valor que não seja booleano true", () => {
    expect(parseAdminMfaPolicy({ enforced: "true", is_admin: 1 })).toEqual(ADMIN_MFA_POLICY_OFF);
  });
});

describe("hasVerifiedTotpFactor", () => {
  it("exige fator verificado", () => {
    expect(hasVerifiedTotpFactor([{ status: "unverified", factor_type: "totp" }])).toBe(false);
    expect(hasVerifiedTotpFactor([{ status: "verified", factor_type: "totp" }])).toBe(true);
  });

  it("lista vazia ou ausente não conta", () => {
    expect(hasVerifiedTotpFactor([])).toBe(false);
    expect(hasVerifiedTotpFactor(null)).toBe(false);
    expect(hasVerifiedTotpFactor(undefined)).toBe(false);
  });
});

describe("adminMfaEnrollmentRequired", () => {
  it("não exige nada com a política desligada, mesmo de admin sem fator", () => {
    expect(
      adminMfaEnrollmentRequired({
        policy: { enforced: false, isAdmin: true },
        hasVerifiedFactor: false,
      }),
    ).toBe(false);
  });

  it("não exige de quem não é admin", () => {
    expect(
      adminMfaEnrollmentRequired({
        policy: { enforced: true, isAdmin: false },
        hasVerifiedFactor: false,
      }),
    ).toBe(false);
  });

  it("exige do admin sem fator quando a política está ligada", () => {
    expect(
      adminMfaEnrollmentRequired({
        policy: { enforced: true, isAdmin: true },
        hasVerifiedFactor: false,
      }),
    ).toBe(true);
  });

  it("não exige do admin que já cadastrou fator", () => {
    expect(
      adminMfaEnrollmentRequired({
        policy: { enforced: true, isAdmin: true },
        hasVerifiedFactor: true,
      }),
    ).toBe(false);
  });
});
