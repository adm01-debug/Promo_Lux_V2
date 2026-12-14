import { assertEquals, assert } from "https://deno.land/std@0.208.0/assert/mod.ts";
import {
  ERRO_ULTIMO_ADMIN,
  idDoGrupoScim,
  normalizeScimPath,
  papelDoIdDeGrupo,
  papelDoNomeDeGrupo,
  parseOperacoesGrupo,
  parsePatchOperations,
  parseUserNameFilter,
  planejarPapeis,
  SCIM_GROUP_SCHEMA,
  SCIM_USER_SCHEMA,
  toScimGroup,
  toScimUser,
  validarAtualizacaoUsuarioScim,
  validarCriacaoUsuarioScim,
  validarOperacoesPatch,
  type MemberRow,
} from "../scim-core.ts";

const member: MemberRow = {
  id: "m1",
  organization_id: "org-1",
  user_id: "user-uuid-1",
  role: "viewer",
  scim_active: true,
  scim_external_id: null,
  created_at: "2026-01-01T00:00:00Z",
};

Deno.test("normalizeScimPath strips gateway prefix", () => {
  assertEquals(normalizeScimPath("/functions/v1/scim/v2/Users"), "/v2/Users");
});

Deno.test("normalizeScimPath strips bare /scim mount", () => {
  assertEquals(normalizeScimPath("/scim/v2/Users/user-1"), "/v2/Users/user-1");
});

Deno.test("normalizeScimPath keeps /v2 paths and normalizes leading slash", () => {
  assertEquals(normalizeScimPath("/v2/Users"), "/v2/Users");
  assertEquals(normalizeScimPath("v2/Users"), "/v2/Users");
});

Deno.test("parseUserNameFilter extracts quoted value", () => {
  assertEquals(parseUserNameFilter('userName eq "ana@empresa.com"'), "ana@empresa.com");
});

Deno.test("parseUserNameFilter is case-insensitive and returns null when absent", () => {
  assertEquals(parseUserNameFilter('USERNAME EQ "x@y.com"'), "x@y.com");
  assertEquals(parseUserNameFilter("displayName co foo"), null);
  assertEquals(parseUserNameFilter(""), null);
});

Deno.test("parsePatchOperations reads path=active boolean", () => {
  const r = parsePatchOperations({
    Operations: [{ op: "replace", path: "active", value: false }],
  });
  assertEquals(r.active, false);
});

Deno.test("parsePatchOperations reads externalId and ignores unrelated ops", () => {
  const r = parsePatchOperations({
    Operations: [
      { op: "replace", path: "externalId", value: "idp-42" },
      { op: "replace", path: "name.formatted", value: "Ignorado" },
    ],
  });
  assertEquals(r.externalId, "idp-42");
  assertEquals(r.active, undefined);
});

Deno.test("parsePatchOperations reads no-path object form", () => {
  const r = parsePatchOperations({
    Operations: [{ op: "replace", value: { active: true, externalId: "x" } }],
  });
  assertEquals(r.active, true);
  assertEquals(r.externalId, "x");
});

Deno.test("toScimUser serializes identity from auth user info", () => {
  const out = toScimUser(
    { ...member, scim_external_id: "ext-1" },
    { email: "ana@empresa.com", fullName: "Ana Silva" },
    "https://proj.supabase.co/functions/v1/scim",
  );
  assertEquals(out.schemas, [SCIM_USER_SCHEMA]);
  assertEquals(out.id, "user-uuid-1");
  assertEquals(out.userName, "ana@empresa.com");
  assertEquals(out.externalId, "ext-1");
  assertEquals(out.active, true);
  assertEquals((out.emails as Array<{ value: string }>)[0].value, "ana@empresa.com");
  assertEquals(
    (out.meta as { location: string }).location,
    "https://proj.supabase.co/functions/v1/scim/v2/Users/user-uuid-1",
  );
});

Deno.test("toScimUser falls back to user_id when email missing and omits externalId", () => {
  const out = toScimUser(member, { email: null, fullName: null }, "https://x");
  assertEquals(out.userName, "user-uuid-1");
  assert(!("externalId" in out));
  assertEquals(out.emails, []);
  assert(!("name" in out));
});

Deno.test("validarCriacaoUsuarioScim aceita payload do Okta (emails com primary/type)", () => {
  const r = validarCriacaoUsuarioScim({
    schemas: ["urn:ietf:params:scim:schemas:core:2.0:User"],
    userName: "ana@empresa.com",
    name: { givenName: "Ana", familyName: "Silva", formatted: "Ana Silva" },
    emails: [{ value: "ana@empresa.com", type: "work", primary: true }],
    active: true,
    externalId: "okta-42",
  });
  assert(r.ok);
  if (!r.ok) return;
  assertEquals(r.valor.email, "ana@empresa.com");
  assertEquals(r.valor.displayName, "Ana Silva");
  assertEquals(r.valor.externalId, "okta-42");
  assertEquals(r.valor.active, true);
});

Deno.test("validarCriacaoUsuarioScim recusa active nao booleano (era lido como true)", () => {
  const r = validarCriacaoUsuarioScim({ userName: "ana@empresa.com", active: "false" });
  assertEquals(r.ok, false);
  if (r.ok) return;
  assertEquals(r.detalhe, "active deve ser booleano");
});

Deno.test("validarCriacaoUsuarioScim recusa emails que nao sao lista", () => {
  const r = validarCriacaoUsuarioScim({ userName: "ana@empresa.com", emails: "ana@empresa.com" });
  assertEquals(r.ok, false);
});

Deno.test("validarCriacaoUsuarioScim recusa corpo sem e-mail", () => {
  const r = validarCriacaoUsuarioScim({ name: { formatted: "Sem Email" } });
  assertEquals(r.ok, false);
  if (r.ok) return;
  assertEquals(r.detalhe, "emails[0].value ou userName obrigatorio");
});

Deno.test("validarCriacaoUsuarioScim recusa valor que nao e e-mail", () => {
  const r = validarCriacaoUsuarioScim({ userName: "nao-e-email" });
  assertEquals(r.ok, false);
});

Deno.test("validarCriacaoUsuarioScim cai para userName quando emails vem vazio", () => {
  const r = validarCriacaoUsuarioScim({ userName: "ana@empresa.com", emails: [] });
  assert(r.ok);
  if (!r.ok) return;
  assertEquals(r.valor.email, "ana@empresa.com");
  assertEquals(r.valor.displayName, "ana@empresa.com");
  assertEquals(r.valor.active, true);
});

Deno.test("validarAtualizacaoUsuarioScim ignora campo de tipo errado que antes sumia calado", () => {
  const r = validarAtualizacaoUsuarioScim({ active: "true" });
  assertEquals(r.ok, false);
});

Deno.test("validarOperacoesPatch aceita replace de active", () => {
  const r = validarOperacoesPatch({ Operations: [{ op: "replace", path: "active", value: false }] });
  assert(r.ok);
});

Deno.test("validarOperacoesPatch recusa Operations que nao e lista", () => {
  const r = validarOperacoesPatch({ Operations: { op: "replace" } });
  assertEquals(r.ok, false);
});

Deno.test("validarOperacoesPatch recusa op desconhecida", () => {
  const r = validarOperacoesPatch({ Operations: [{ op: "delete", path: "active", value: true }] });
  assertEquals(r.ok, false);
});

Deno.test("validarOperacoesPatch recusa value nao booleano em path active", () => {
  const r = validarOperacoesPatch({ Operations: [{ op: "replace", path: "active", value: "false" }] });
  assertEquals(r.ok, false);
});

// ── Groups (RFC 7644 §4) ────────────────────────────────────────────────────

Deno.test("papelDoNomeDeGrupo traduz os nomes que os IdPs usam", () => {
  assertEquals(papelDoNomeDeGrupo("LUX Admins"), "admin");
  assertEquals(papelDoNomeDeGrupo("Administradores"), "admin");
  assertEquals(papelDoNomeDeGrupo("Gerentes Comerciais"), "manager");
  assertEquals(papelDoNomeDeGrupo("Sales Team"), "sdr");
  assertEquals(papelDoNomeDeGrupo("Somente Leitura"), "viewer");
  assertEquals(papelDoNomeDeGrupo("Financeiro"), null);
  assertEquals(papelDoNomeDeGrupo(""), null);
});

Deno.test("id do grupo e estavel e volta para o papel", () => {
  assertEquals(idDoGrupoScim("admin"), "lux-admin");
  assertEquals(papelDoIdDeGrupo("lux-admin"), "admin");
  assertEquals(papelDoIdDeGrupo("lux-manager"), "manager");
  assertEquals(papelDoIdDeGrupo("outro"), null);
});

Deno.test("toScimGroup expoe membros com $ref de User", () => {
  const g = toScimGroup("admin", ["u1", "u2"], "https://x/functions/v1/scim");
  assertEquals(g.schemas, [SCIM_GROUP_SCHEMA]);
  assertEquals(g.id, "lux-admin");
  assertEquals(g.displayName, "LUX ADMIN");
  const membros = g.members as Array<Record<string, unknown>>;
  assertEquals(membros.length, 2);
  assertEquals(membros[0].value, "u1");
  assertEquals(membros[0].$ref, "https://x/functions/v1/scim/v2/Users/u1");
});

Deno.test("parseOperacoesGrupo le add/replace/remove do IdP", () => {
  const add = parseOperacoesGrupo({
    Operations: [{ op: "add", path: "members", value: [{ value: "u1" }, { value: "u2" }] }],
  });
  assert(add.ok);
  assertEquals(add.ok && add.valor.adicionar, ["u1", "u2"]);

  const remove = parseOperacoesGrupo({
    Operations: [{ op: "Remove", path: 'members[value eq "u1"]' }],
  });
  assert(remove.ok);
  assertEquals(remove.ok && remove.valor.remover, ["u1"]);

  const replace = parseOperacoesGrupo({
    Operations: [{ op: "replace", value: [{ value: "u3" }] }],
  });
  assert(replace.ok);
  assertEquals(replace.ok && replace.valor.substituir, ["u3"]);
});

Deno.test("parseOperacoesGrupo do PUT usa members direto e exige a lista", () => {
  const ok = parseOperacoesGrupo({ members: [{ value: "u1" }] }, true);
  assert(ok.ok);
  assertEquals(ok.ok && ok.valor.substituir, ["u1"]);
  assertEquals(parseOperacoesGrupo({}, true).ok, false);
  assertEquals(parseOperacoesGrupo({ Operations: [{ op: "move" }] }).ok, false);
});

Deno.test("planejarPapeis promove quem entra no grupo e rebaixa quem sai", () => {
  const plano = planejarPapeis(
    { u1: "viewer", u2: "admin" },
    { adicionar: ["u1"], remover: ["u2"], substituir: null },
    "admin",
  );
  assert(plano.ok);
  const mudancas = plano.ok ? plano.valor : [];
  assertEquals(mudancas.length, 2);
  assertEquals(mudancas.find((m) => m.userId === "u1")?.para, "admin");
  assertEquals(mudancas.find((m) => m.userId === "u2")?.para, "viewer");
});

Deno.test("planejarPapeis com replace define a lista exata do grupo", () => {
  const plano = planejarPapeis(
    { u1: "sdr", u2: "sdr", u3: "viewer" },
    { adicionar: [], remover: [], substituir: ["u1"] },
    "sdr",
  );
  assert(plano.ok);
  const mudancas = plano.ok ? plano.valor : [];
  assertEquals(mudancas, [{ userId: "u2", de: "sdr", para: "viewer" }]);
});

Deno.test("planejarPapeis recusa id que nao e membro da organizacao", () => {
  const plano = planejarPapeis({ u1: "viewer" }, { adicionar: ["intruso"], remover: [], substituir: null }, "admin");
  assertEquals(plano.ok, false);
});

Deno.test("planejarPapeis recusa operacao que zeraria os administradores", () => {
  const plano = planejarPapeis(
    { u1: "admin" },
    { adicionar: [], remover: [], substituir: [] },
    "admin",
  );
  assertEquals(plano.ok, false);
  assertEquals(plano.ok === false && plano.detalhe, ERRO_ULTIMO_ADMIN);
});

Deno.test("planejarPapeis protege o papel minimo (viewer) de remocao", () => {
  const plano = planejarPapeis({ u1: "viewer" }, { adicionar: [], remover: ["u1"], substituir: null }, "viewer");
  assertEquals(plano.ok, false);
});

Deno.test("planejarPapeis sem mudanca devolve lista vazia", () => {
  const plano = planejarPapeis({ u1: "admin" }, { adicionar: ["u1"], remover: [], substituir: null }, "admin");
  assert(plano.ok);
  assertEquals(plano.ok && plano.valor, []);
});