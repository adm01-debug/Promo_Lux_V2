// Pure helpers do endpoint SCIM 2.0 (sem I/O), extraídos para teste unitário.
// Mantidos aqui para que a função scim/index.ts fique testável via deno test.

export const SCIM_USER_SCHEMA = "urn:ietf:params:scim:schemas:core:2.0:User";
export const SCIM_LIST_SCHEMA = "urn:ietf:params:scim:api:messages:2.0:ListResponse";

export interface MemberRow {
  id: string;
  organization_id: string;
  user_id: string;
  role: string;
  scim_active: boolean;
  scim_external_id: string | null;
  created_at: string;
}

export interface AuthUserInfo {
  email: string | null;
  fullName: string | null;
}

/** Resultado de validação: ou o valor tipado, ou o detalhe para o erro SCIM. */
export type ResultadoScim<T> =
  | { ok: true; valor: T }
  | { ok: false; detalhe: string };

export interface CriacaoUsuarioScim {
  email: string;
  displayName: string | null;
  externalId: string | null;
  active: boolean;
}

export interface AtualizacaoUsuarioScim {
  active?: boolean;
  externalId?: string;
}

const OPERACOES_PATCH = new Set(["add", "replace", "remove"]);

function objetoJson(valor: unknown): Record<string, unknown> | null {
  return valor && typeof valor === "object" && !Array.isArray(valor)
    ? (valor as Record<string, unknown>)
    : null;
}

/**
 * Valida o payload de criação de usuário (RFC 7644 §3.3). Os IdPs mandam
 * `emails`/`name` com campos extras (`type`, `primary`, `givenName`...), então
 * a validação olha só o tipo do que é usado — corpo malformado vira 400
 * `invalidValue` em vez de criar usuário com dado errado.
 */
export function validarCriacaoUsuarioScim(body: unknown): ResultadoScim<CriacaoUsuarioScim> {
  const raiz = objetoJson(body);
  if (!raiz) return { ok: false, detalhe: "Payload deve ser um objeto JSON" };

  if (raiz.emails !== undefined) {
    if (!Array.isArray(raiz.emails)) return { ok: false, detalhe: "emails deve ser uma lista" };
    for (const item of raiz.emails) {
      const email = objetoJson(item);
      if (!email) return { ok: false, detalhe: "emails[i] deve ser um objeto" };
      if (email.value !== undefined && typeof email.value !== "string") {
        return { ok: false, detalhe: "emails[i].value deve ser texto" };
      }
    }
  }
  if (raiz.userName !== undefined && typeof raiz.userName !== "string") {
    return { ok: false, detalhe: "userName deve ser texto" };
  }
  if (raiz.displayName !== undefined && typeof raiz.displayName !== "string") {
    return { ok: false, detalhe: "displayName deve ser texto" };
  }
  if (raiz.externalId !== undefined && typeof raiz.externalId !== "string") {
    return { ok: false, detalhe: "externalId deve ser texto" };
  }
  // `active` como string ja foi lido como `true` pelo `!!body.active`: o IdP
  // mandava `"false"` e o membro entrava ativo.
  if (raiz.active !== undefined && typeof raiz.active !== "boolean") {
    return { ok: false, detalhe: "active deve ser booleano" };
  }

  let formatted: string | undefined;
  if (raiz.name !== undefined) {
    const nome = objetoJson(raiz.name);
    if (!nome) return { ok: false, detalhe: "name deve ser um objeto" };
    if (nome.formatted !== undefined) {
      if (typeof nome.formatted !== "string") {
        return { ok: false, detalhe: "name.formatted deve ser texto" };
      }
      formatted = nome.formatted;
    }
  }

  const emails = (raiz.emails ?? []) as Array<{ value?: string }>;
  const bruto = emails[0]?.value ?? (raiz.userName as string | undefined) ?? "";
  const email = bruto.trim();
  if (!email) return { ok: false, detalhe: "emails[0].value ou userName obrigatorio" };
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) {
    return { ok: false, detalhe: "emails[0].value nao e um e-mail valido" };
  }

  return {
    ok: true,
    valor: {
      email,
      displayName: formatted ?? (raiz.displayName as string | undefined) ?? email,
      externalId: (raiz.externalId as string | undefined) ?? null,
      active: raiz.active === undefined ? true : raiz.active === true,
    },
  };
}

/** Valida o payload do PUT (substituição): só `active` e `externalId` têm efeito. */
export function validarAtualizacaoUsuarioScim(
  body: unknown,
): ResultadoScim<AtualizacaoUsuarioScim> {
  const raiz = objetoJson(body);
  if (!raiz) return { ok: false, detalhe: "Payload deve ser um objeto JSON" };
  if (raiz.active !== undefined && typeof raiz.active !== "boolean") {
    return { ok: false, detalhe: "active deve ser booleano" };
  }
  if (raiz.externalId !== undefined && typeof raiz.externalId !== "string") {
    return { ok: false, detalhe: "externalId deve ser texto" };
  }

  const valor: AtualizacaoUsuarioScim = {};
  if (typeof raiz.active === "boolean") valor.active = raiz.active;
  if (typeof raiz.externalId === "string") valor.externalId = raiz.externalId;
  return { ok: true, valor };
}

/** Valida a estrutura de `Operations` antes de interpretar o PATCH. */
export function validarOperacoesPatch(body: unknown): ResultadoScim<null> {
  const raiz = objetoJson(body);
  if (!raiz) return { ok: false, detalhe: "Payload deve ser um objeto JSON" };
  if (raiz.Operations === undefined) return { ok: false, detalhe: "Operations obrigatorio" };
  if (!Array.isArray(raiz.Operations)) {
    return { ok: false, detalhe: "Operations deve ser uma lista" };
  }

  for (const item of raiz.Operations) {
    const op = objetoJson(item);
    if (!op) return { ok: false, detalhe: "Operations[i] deve ser um objeto" };
    if (op.op !== undefined) {
      if (typeof op.op !== "string" || !OPERACOES_PATCH.has(op.op.toLowerCase())) {
        return { ok: false, detalhe: "Operations[i].op deve ser add, replace ou remove" };
      }
    }
    if (op.path !== undefined && typeof op.path !== "string") {
      return { ok: false, detalhe: "Operations[i].path deve ser texto" };
    }
    const caminho = typeof op.path === "string" ? op.path.toLowerCase() : null;
    if (caminho === "active" && typeof op.value !== "boolean") {
      return { ok: false, detalhe: "Operations com path active exigem value booleano" };
    }
    if (caminho === "externalid" && typeof op.value !== "string") {
      return { ok: false, detalhe: "Operations com path externalId exigem value texto" };
    }
  }

  return { ok: true, valor: null };
}

/**
 * Normaliza o path recebido. Tolera o prefixo do gateway
 * (`/functions/v1/scim`) e o mount direto (`/scim`), sempre retornando
 * um path começando por `/`.
 */
export function normalizeScimPath(pathname: string): string {
  let path = pathname;
  path = path.replace(/^\/functions\/v1\/scim/, "");
  path = path.replace(/^\/scim/, "");
  if (!path.startsWith("/")) path = `/${path}`;
  return path;
}

/** Extrai o filtro `userName eq "valor"` de uma query string SCIM. */
export function parseUserNameFilter(filter: string): string | null {
  const m = filter.match(/userName\s+eq\s+"([^"]+)"/i);
  return m ? m[1] : null;
}

/** Extrai `active` / `externalId` de um payload PATCH (RFC 7644 §3.5.2). */
export function parsePatchOperations(body: Record<string, unknown>): {
  active?: boolean;
  externalId?: string;
} {
  const result: { active?: boolean; externalId?: string } = {};
  const ops = (body.Operations ?? []) as Array<Record<string, unknown>>;
  for (const op of ops) {
    const opPath = (op.path as string | undefined)?.toLowerCase();
    if (opPath === "active" && typeof op.value === "boolean") result.active = op.value;
    if (opPath === "externalid" && typeof op.value === "string") result.externalId = op.value;
    if (!op.path && op.value && typeof op.value === "object") {
      const v = op.value as Record<string, unknown>;
      if (typeof v.active === "boolean") result.active = v.active;
      if (typeof v.externalId === "string") result.externalId = v.externalId;
    }
  }
  return result;
}

/** Serializa um membro + info do usuário no formato de recurso SCIM User. */
export function toScimUser(
  member: MemberRow,
  info: AuthUserInfo,
  baseUrl: string,
): Record<string, unknown> {
  return {
    schemas: [SCIM_USER_SCHEMA],
    id: member.user_id,
    ...(member.scim_external_id ? { externalId: member.scim_external_id } : {}),
    userName: info.email ?? member.user_id,
    ...(info.fullName ? { name: { formatted: info.fullName } } : {}),
    emails: info.email ? [{ value: info.email, primary: true }] : [],
    active: member.scim_active,
    meta: {
      resourceType: "User",
      created: member.created_at,
      location: `${baseUrl}/v2/Users/${member.user_id}`,
    },
  };
}
