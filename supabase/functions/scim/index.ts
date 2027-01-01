// SCIM 2.0 provisioning endpoint.
//
// Base URL: {SUPABASE_URL}/functions/v1/scim/v2
// Auth:     Authorization: Bearer <scim_token>  +  X-Org-Id: <org_uuid>
//
// Routes:
//   GET    /v2/ServiceProviderConfig
//   GET    /v2/Users?filter=userName eq "email"&startIndex=1&count=100
//   GET    /v2/Users/:id
//   POST   /v2/Users
//   PUT    /v2/Users/:id
//   PATCH  /v2/Users/:id
//   DELETE /v2/Users/:id
//   GET    /v2/Groups            (um grupo por papel: LUX ADMIN/SDR/VIEWER...)
//   GET    /v2/Groups/:id
//   POST   /v2/Groups
//   PUT    /v2/Groups/:id
//   PATCH  /v2/Groups/:id        (mapeia grupo do IdP -> papel do LUX)
//
// Identidade: o `id` do recurso SCIM é o `user_id` (auth.users.id), estável entre
// renomeações/rotação de e-mail. E-mail e nome vêm da Admin API (service_role),
// pois `auth.users` não é exposto pelo PostgREST.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { corsPara } from "../_shared/cors.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import {
  type AuthUserInfo,
  ERRO_ULTIMO_ADMIN,
  type MemberRow,
  normalizeScimPath,
  PAPEIS_SCIM_CONHECIDOS,
  papelDoIdDeGrupo,
  papelDoNomeDeGrupo,
  parseOperacoesGrupo,
  parsePatchOperations,
  parseUserNameFilter,
  planejarPapeis,
  SCIM_LIST_SCHEMA,
  toScimGroup,
  toScimUser,
  validarAtualizacaoUsuarioScim,
  validarCriacaoUsuarioScim,
  validarOperacoesPatch,
} from "../_shared/scim-core.ts";

const SCIM_ERROR_SCHEMA = "urn:ietf:params:scim:api:messages:2.0:Error";

const SCIM_CONTENT_TYPE = "application/scim+json";

function scimJson(req: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsPara(req), "Content-Type": SCIM_CONTENT_TYPE },
  });
}

function scimError(req: Request, detail: string, status: number, scimType?: string) {
  return scimJson(
    req,
    {
      schemas: [SCIM_ERROR_SCHEMA],
      detail,
      ...(scimType ? { scimType } : {}),
      status: String(status),
    },
    status,
  );
}

const MEMBER_COLS = "id, organization_id, user_id, role, scim_active, scim_external_id, created_at";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsPara(req) });

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const url = new URL(req.url);
  const baseUrl = `${url.origin}${url.pathname.replace(/\/v2\/.*$/, "")}`;
  const path = normalizeScimPath(url.pathname);

  const orgId = req.headers.get("x-org-id")?.trim();
  if (!orgId) return scimError(req, "Header X-Org-Id obrigatorio", 400, "invalidValue");

  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
  if (!token) return scimError(req, "Authorization Bearer token obrigatorio", 401, "invalidValue");

  const { data: tokenValid, error: tokenErr } = await admin.rpc("verify_scim_token", {
    p_org_id: orgId,
    p_token: token,
  });
  if (tokenErr || !tokenValid) {
    return scimError(req, "Token invalido ou nao configurado", 401, "invalidValue");
  }

  // ── ServiceProviderConfig ────────────────────────────────────────────────
  if (path === "/v2/ServiceProviderConfig" && req.method === "GET") {
    return scimJson(req, {
      schemas: ["urn:ietf:params:scim:schemas:core:2.0:ServiceProviderConfig"],
      documentationUri: "https://datatracker.ietf.org/doc/html/rfc7644",
      patch: { supported: true },
      bulk: { supported: false, maxOperations: 0, maxPayloadSize: 0 },
      filter: { supported: true, maxResults: 200 },
      changePassword: { supported: false },
      sort: { supported: false },
      etag: { supported: false },
      authenticationSchemes: [
        {
          type: "oauthbearertoken",
          name: "Bearer Token",
          description: "SCIM Bearer Token da organizacao",
          primary: true,
        },
      ],
    });
  }

  // E-mail/nome a partir da Admin API (auth.users)
  async function userInfo(userId: string): Promise<AuthUserInfo> {
    const { data } = await admin.auth.admin.getUserById(userId);
    const u = data?.user;
    if (!u) return { email: null, fullName: null };
    const meta = (u.user_metadata ?? {}) as Record<string, unknown>;
    return {
      email: u.email ?? null,
      fullName: (meta.full_name as string | undefined) ?? null,
    };
  }

  // ── List Users ───────────────────────────────────────────────────────────
  if (path === "/v2/Users" && req.method === "GET") {
    const filter = url.searchParams.get("filter") ?? "";
    const startIndex = Math.max(1, parseInt(url.searchParams.get("startIndex") ?? "1", 10) || 1);
    const count = Math.min(200, parseInt(url.searchParams.get("count") ?? "100", 10) || 100);

    const { data: members, error } = await admin
      .from("organization_members")
      .select(MEMBER_COLS)
      .eq("organization_id", orgId)
      .order("created_at", { ascending: true });

    if (error) {
      logErro("scim", "membros_falhou", { detalheInterno: error.message }, req);
      return scimError(req, error.message, 500);
    }

    const userNameFilter = parseUserNameFilter(filter);
    const resources: Record<string, unknown>[] = [];
    for (const member of (members ?? []) as MemberRow[]) {
      const info = await userInfo(member.user_id);
      if (
        userNameFilter &&
        (info.email ?? "").toLowerCase() !== userNameFilter.toLowerCase()
      ) {
        continue;
      }
      resources.push(toScimUser(member, info, baseUrl));
    }

    const page = resources.slice(startIndex - 1, startIndex - 1 + count);
    return scimJson(req, {
      schemas: [SCIM_LIST_SCHEMA],
      totalResults: resources.length,
      startIndex,
      itemsPerPage: page.length,
      Resources: page,
    });
  }

  // ── Get / Update / Patch / Delete User ───────────────────────────────────
  const userMatch = path.match(/^\/v2\/Users\/([^/]+)$/);

  if (userMatch && req.method === "GET") {
    const userId = userMatch[1];
    const { data: member, error } = await admin
      .from("organization_members")
      .select(MEMBER_COLS)
      .eq("organization_id", orgId)
      .eq("user_id", userId)
      .single();

    if (error || !member) return scimError(req, "User not found", 404);
    const info = await userInfo(userId);
    return scimJson(req, toScimUser(member as MemberRow, info, baseUrl));
  }

  // ── Create User ──────────────────────────────────────────────────────────
  if (path === "/v2/Users" && req.method === "POST") {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return scimError(req, "JSON invalido", 400, "invalidSyntax");
    }

    const validacao = validarCriacaoUsuarioScim(body);
    if (!validacao.ok) return scimError(req, validacao.detalhe, 400, "invalidValue");

    const { email, displayName, externalId, active } = validacao.valor;

    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: displayName ? { full_name: displayName } : {},
    });

    if (createErr || !created.user) {
      return scimError(req, createErr?.message ?? "Falha ao criar usuario", 409, "uniqueness");
    }
    const newUserId = created.user.id;

    const { data: member, error: memErr } = await admin
      .from("organization_members")
      .insert({
        organization_id: orgId,
        user_id: newUserId,
        role: "viewer",
        scim_active: active,
        scim_external_id: externalId ?? null,
      })
      .select(MEMBER_COLS)
      .single();

    if (memErr) {
      // Rollback: remove o usuario criado para nao deixar orfao no GoTrue
      await admin.auth.admin.deleteUser(newUserId).catch(() => {});
      return scimError(req, memErr.message, 409, "uniqueness");
    }

    const info = await userInfo(newUserId);
    return scimJson(req, toScimUser(member as MemberRow, info, baseUrl), 201);
  }

  // ── Update (PUT) / Patch (PATCH) ─────────────────────────────────────────

  if (userMatch && (req.method === "PUT" || req.method === "PATCH")) {
    const userId = userMatch[1];
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return scimError(req, "JSON invalido", 400, "invalidSyntax");
    }

    let active: boolean | undefined;
    let externalId: string | undefined;

    if (req.method === "PATCH") {
      const operacoes = validarOperacoesPatch(body);
      if (!operacoes.ok) return scimError(req, operacoes.detalhe, 400, "invalidValue");
      const parsed = parsePatchOperations(body as Record<string, unknown>);
      active = parsed.active;
      externalId = parsed.externalId;
    } else {
      const validacao = validarAtualizacaoUsuarioScim(body);
      if (!validacao.ok) return scimError(req, validacao.detalhe, 400, "invalidValue");
      active = validacao.valor.active;
      externalId = validacao.valor.externalId;
    }

    const updateData: Record<string, unknown> = {};
    if (active !== undefined) updateData.scim_active = active;
    if (externalId !== undefined) updateData.scim_external_id = externalId;

    if (Object.keys(updateData).length === 0) {
      return scimError(req, "Nenhum campo suportado para atualizar", 400, "invalidValue");
    }

    const { data: member, error } = await admin
      .from("organization_members")
      .update(updateData)
      .eq("organization_id", orgId)
      .eq("user_id", userId)
      .select(MEMBER_COLS)
      .single();

    if (error || !member) return scimError(req, "User not found", 404);
    const info = await userInfo(userId);
    return scimJson(req, toScimUser(member as MemberRow, info, baseUrl));
  }

  // ── Delete (Deprovision) ─────────────────────────────────────────────────
  if (userMatch && req.method === "DELETE") {
    const userId = userMatch[1];
    // Soft deprovision: mantém histórico/auditoria; IdP readicionando reativa.
    const { error } = await admin
      .from("organization_members")
      .update({ scim_active: false })
      .eq("organization_id", orgId)
      .eq("user_id", userId);

    if (error) {
      logErro("scim", "desativacao_falhou", { detalheInterno: error.message }, req);
      return scimError(req, error.message, 404);
    }
    return new Response(null, { status: 204, headers: corsPara(req) });
  }

  // ── Groups ───────────────────────────────────────────────────────────────
  //
  // Não existe tabela de grupos: o grupo É o papel (`organization_members.role`).
  // `/Groups` publica `LUX ADMIN`, `LUX SDR`, `LUX VIEWER` (e qualquer papel que
  // apareça em membro da organização, como `manager`) e o PATCH dos membros
  // troca o papel do usuário. É o mapeamento grupo→papel que o IdP precisa para
  // provisionar acesso sem ninguém configurar grupo duplicado no LUX.

  async function membrosPorPapel(): Promise<Map<string, string[]> | null> {
    const { data, error } = await admin
      .from("organization_members")
      .select("user_id, role")
      .eq("organization_id", orgId);
    if (error) return null;
    const mapa = new Map<string, string[]>();
    for (const m of (data ?? []) as Array<{ user_id: string; role: string }>) {
      const lista = mapa.get(m.role) ?? [];
      lista.push(m.user_id);
      mapa.set(m.role, lista);
    }
    return mapa;
  }

  const papelConhecido = (papel: string, mapa: Map<string, string[]>): boolean =>
    PAPEIS_SCIM_CONHECIDOS.includes(papel) || mapa.has(papel);

  const pagina = (itens: unknown[], startIndex: number, count: number) => ({
    schemas: [SCIM_LIST_SCHEMA],
    totalResults: itens.length,
    startIndex,
    itemsPerPage: Math.min(count, Math.max(0, itens.length - (startIndex - 1))),
    Resources: itens.slice(startIndex - 1, startIndex - 1 + count),
  });

  if (path === "/v2/Groups" && req.method === "GET") {
    const mapa = await membrosPorPapel();
    if (!mapa) return scimError(req, "Falha ao ler membros da organizacao", 500);

    const startIndex = Math.max(1, parseInt(url.searchParams.get("startIndex") ?? "1", 10) || 1);
    const count = Math.min(200, parseInt(url.searchParams.get("count") ?? "100", 10) || 100);
    const filtroNome = (url.searchParams.get("filter") ?? "")
      .match(/displayName\s+eq\s+"([^"]+)"/i)?.[1] ?? null;

    const papeis = [...new Set([...PAPEIS_SCIM_CONHECIDOS, ...mapa.keys()])].sort();
    let recursos = papeis.map((papel) => toScimGroup(papel, mapa.get(papel) ?? [], baseUrl));
    if (filtroNome) {
      const alvo = filtroNome.trim().toLowerCase();
      recursos = recursos.filter((r) =>
        String(r.displayName).toLowerCase() === alvo || String(r.id).toLowerCase() === alvo
      );
    }

    return scimJson(req, pagina(recursos, startIndex, count));
  }

  const groupMatch = path.match(/^\/v2\/Groups\/([^/]+)$/);

  if (groupMatch && req.method === "GET") {
    const papel = papelDoIdDeGrupo(decodeURIComponent(groupMatch[1])) ??
      papelDoNomeDeGrupo(decodeURIComponent(groupMatch[1]));
    const mapa = await membrosPorPapel();
    if (!mapa) return scimError(req, "Falha ao ler membros da organizacao", 500);
    if (!papel || !papelConhecido(papel, mapa)) return scimError(req, "Group not found", 404);
    return scimJson(req, toScimGroup(papel, mapa.get(papel) ?? [], baseUrl));
  }

  if (path === "/v2/Groups" && req.method === "POST") {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return scimError(req, "JSON invalido", 400, "invalidSyntax");
    }
    const raiz = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
    const papel = papelDoNomeDeGrupo(String(raiz.displayName ?? "")) ??
      papelDoIdDeGrupo(String(raiz.externalId ?? raiz.id ?? ""));
    if (!papel) {
      return scimError(
        req,
        "displayName do grupo precisa indicar o papel (admin, manager, sdr ou viewer)",
        400,
        "invalidValue",
      );
    }

    const mapa = await membrosPorPapel();
    if (!mapa) return scimError(req, "Falha ao ler membros da organizacao", 500);

    if (raiz.members !== undefined) {
      const ops = parseOperacoesGrupo(body, true);
      if (!ops.ok) return scimError(req, ops.detalhe, 400, "invalidValue");
      const plano = planejarPapeis(Object.fromEntries(
        [...mapa].flatMap(([p, ids]) => ids.map((id) => [id, p] as [string, string])),
      ), ops.valor, papel);
      if (!plano.ok) {
        return scimError(req, plano.detalhe, plano.detalhe === ERRO_ULTIMO_ADMIN ? 409 : 400, "invalidValue");
      }
      for (const mudanca of plano.valor) {
        const { error } = await admin.from("organization_members")
          .update({ role: mudanca.para })
          .eq("organization_id", orgId)
          .eq("user_id", mudanca.userId);
        if (error) {
          logErro("scim", "atualizacao_falhou", { detalheInterno: error.message }, req);
          return scimError(req, error.message, 500);
        }
      }
    }

    const atualizado = await membrosPorPapel();
    return scimJson(req, toScimGroup(papel, atualizado?.get(papel) ?? [], baseUrl), 201);
  }

  if (groupMatch && (req.method === "PUT" || req.method === "PATCH")) {
    const papel = papelDoIdDeGrupo(decodeURIComponent(groupMatch[1]));
    const mapa = await membrosPorPapel();
    if (!mapa) return scimError(req, "Falha ao ler membros da organizacao", 500);
    if (!papel || !papelConhecido(papel, mapa)) return scimError(req, "Group not found", 404);

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return scimError(req, "JSON invalido", 400, "invalidSyntax");
    }

    const ops = parseOperacoesGrupo(body, req.method === "PUT");
    if (!ops.ok) return scimError(req, ops.detalhe, 400, "invalidValue");

    const papeisAtuais = Object.fromEntries(
      [...mapa].flatMap(([p, ids]) => ids.map((id) => [id, p] as [string, string])),
    );
    const plano = planejarPapeis(papeisAtuais, ops.valor, papel);
    if (!plano.ok) {
      return scimError(req, plano.detalhe, plano.detalhe === ERRO_ULTIMO_ADMIN ? 409 : 400, "invalidValue");
    }

    for (const mudanca of plano.valor) {
      const { error } = await admin.from("organization_members")
        .update({ role: mudanca.para })
        .eq("organization_id", orgId)
        .eq("user_id", mudanca.userId);
      if (error) {
        logErro("scim", "atualizacao_falhou", { detalheInterno: error.message }, req);
        return scimError(req, error.message, 500);
      }
    }

    const atualizado = await membrosPorPapel();
    return scimJson(req, toScimGroup(papel, atualizado?.get(papel) ?? [], baseUrl));
  }

  if (groupMatch && req.method === "DELETE") {
    // Grupo de papel não se remove: a organização precisa de todos os papéis, e
    // desprovisionar usuário é `DELETE /Users` (soft delete em `scim_active`).
    return scimError(
      req,
      "Grupos de papel nao podem ser removidos; use DELETE /Users para desprovisionar",
      409,
      "mutability",
    );
  }

  return scimError(req, "Endpoint nao encontrado", 404);
});
