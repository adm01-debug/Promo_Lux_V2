import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  resolverOrganizacaoAtiva,
  type SupabaseRpc,
} from "../organizacao-ativa.ts";

const RAIZ = join(__dirname, "..", "..");

/**
 * E015 / A-017 — quem participa de duas organizacoes nao pode gastar nem
 * falar em nome da errada.
 *
 * As edges abaixo so podem resolver a organizacao pelo helper
 * `_shared/organizacao-ativa.ts`. O teste reprova edge liberada que volte a
 * chamar `default_org_for_current_user` por conta propria (o que nunca
 * respeita a organizacao ativa da tela e cai sempre na primeira do usuario).
 */
const LIBERADAS = [
  "lusha-reveal/index.ts",
  "message-send/index.ts",
  "email-writer-bulk/index.ts",
  "push-send/index.ts",
  "calendar-sync/index.ts",
];

function fonte(rel: string) {
  return readFileSync(join(RAIZ, rel), "utf8");
}

function fakeRpc(mapa: Record<string, { data: unknown; error: null }>) {
  const chamadas: Array<{ fn: string; args: Record<string, unknown> }> = [];
  const client: SupabaseRpc = {
    rpc: vi.fn(async (fn: string, args?: Record<string, unknown>) => {
      chamadas.push({ fn, args: args ?? {} });
      return mapa[fn] ?? { data: null, error: null };
    }) as unknown as SupabaseRpc["rpc"],
  };
  return { client, chamadas };
}

describe("E015 — organizacao ativa", () => {
  it("organizacao informada e do usuario: usa a informada", async () => {
    const { client, chamadas } = fakeRpc({
      is_org_member: { data: true, error: null },
    });
    const r = await resolverOrganizacaoAtiva(client, "u1", "org-b");
    expect(r).toEqual({ ok: true, organizationId: "org-b" });
    expect(chamadas[0]).toEqual({
      fn: "is_org_member",
      args: { _org_id: "org-b", _user_id: "u1" },
    });
  });

  it("organizacao alheia: recusa 403 sem cair na padrao", async () => {
    const { client, chamadas } = fakeRpc({
      is_org_member: { data: false, error: null },
    });
    const r = await resolverOrganizacaoAtiva(client, "u1", "org-alheia");
    expect(r).toMatchObject({ ok: false, erro: "org_nao_membro" });
    expect(chamadas.some((c) => c.fn === "default_org_for_current_user")).toBe(
      false,
    );
  });

  it("sem organizacao informada: usa a padrao do usuario", async () => {
    const { client } = fakeRpc({
      default_org_for_current_user: { data: "org-padrao", error: null },
    });
    const r = await resolverOrganizacaoAtiva(client, "u1", null);
    expect(r).toEqual({ ok: true, organizationId: "org-padrao" });
  });

  it("sem organizacao informada e sem padrao: recusa", async () => {
    const { client } = fakeRpc({
      default_org_for_current_user: { data: null, error: null },
    });
    const r = await resolverOrganizacaoAtiva(client, "u1", undefined);
    expect(r).toMatchObject({ ok: false, erro: "sem_organizacao" });
  });

  it.each(LIBERADAS)(
    "edge liberada usa o helper e nao chama a padrao solta: %s",
    (rel) => {
      const s = fonte(rel);
      expect(s).toContain("resolverOrganizacaoAtiva");
      expect(s).not.toMatch(
        /client\.rpc\(\s*["']default_org_for_current_user["']/,
      );
    },
  );
});
