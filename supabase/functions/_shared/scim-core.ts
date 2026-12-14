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

// ── Groups (RFC 7644 §4) ────────────────────────────────────────────────────
//
// Não existe tabela de grupos: o grupo É o papel (`organization_members.role`).
// `/Groups` publica um grupo por papel — o IdP enxerga `LUX ADMIN`, `LUX SDR`
// e `LUX VIEWER` e, ao empurrar membros para um deles, o LUX troca o papel do
// usuário. Assim o mapeamento grupo→papel funciona sem DDL e sem pedir que o
// cliente cadastre grupos duplicados no LUX.

export const SCIM_GROUP_SCHEMA = "urn:ietf:params:scim:schemas:core:2.0:Group";

/**
 * Papéis do enum `app_role` que existem hoje. Papéis novos (ex.: `manager`,
 * PR #615) não precisam de alteração aqui: `/Groups` também publica qualquer
 * papel que apareça em membro da organização.
 */
export const PAPEIS_SCIM_CONHECIDOS = ["admin", "sdr", "viewer"];

/** Papel usado quando alguém sai de um grupo e não pode ficar sem papel. */
export const PAPEL_MINIMO_SCIM = "viewer";

/** Detalhe do 409 quando a operação zeraria os administradores da organização. */
export const ERRO_ULTIMO_ADMIN =
  "A operacao deixaria a organizacao sem administrador; nomeie outro membro antes";

const semAcento = (v: string): string =>
  v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/**
 * Traduz o nome do grupo do IdP (`LUX Admins`, `Gerentes`, `Sales Team`) para
 * o papel correspondente. Retorna `null` quando o nome não indica papel — o
 * grupo é ignorado em vez de virar papel inventado.
 */
export function papelDoNomeDeGrupo(nome: string): string | null {
  const tokens = semAcento(nome).replace(/[^a-z0-9]+/g, " ").trim().split(" ");
  const tem = (...palavras: string[]) => palavras.some((p) => tokens.includes(p));
  if (tem("admin", "admins", "administrador", "administradores", "owner", "owners", "proprietario")) {
    return "admin";
  }
  if (tem("manager", "managers", "gerente", "gerentes", "gestor", "gestores")) return "manager";
  if (tem("sdr", "sdrs", "vendas", "vendedor", "vendedores", "sales")) return "sdr";
  if (tem("viewer", "viewers", "leitor", "leitores", "leitura", "consulta", "readonly")) {
    return "viewer";
  }
  return null;
}

export function idDoGrupoScim(papel: string): string {
  return `lux-${papel}`;
}

export function papelDoIdDeGrupo(id: string): string | null {
  const m = id.match(/^lux-([a-z_]{3,20})$/);
  return m ? m[1] : null;
}

export function nomeDoGrupoScim(papel: string): string {
  return `LUX ${papel.toUpperCase()}`;
}

/** Serializa um papel + os `user_id` que o possuem no formato SCIM Group. */
export function toScimGroup(
  papel: string,
  membros: string[],
  baseUrl: string,
): Record<string, unknown> {
  const id = idDoGrupoScim(papel);
  return {
    schemas: [SCIM_GROUP_SCHEMA],
    id,
    externalId: id,
    displayName: nomeDoGrupoScim(papel),
    members: membros.map((userId) => ({
      value: userId,
      $ref: `${baseUrl}/v2/Users/${userId}`,
      type: "User",
    })),
    meta: { resourceType: "Group", location: `${baseUrl}/v2/Groups/${id}` },
  };
}

export interface OperacoesGrupo {
  adicionar: string[];
  remover: string[];
  substituir: string[] | null;
}

/** Ids de usuário dentro de um `value` de operação (`[{value}, ...]` ou string). */
function idsDoValor(valor: unknown): string[] {
  if (typeof valor === "string") return valor.trim() ? [valor.trim()] : [];
  if (!Array.isArray(valor)) return [];
  const ids: string[] = [];
  for (const item of valor) {
    if (typeof item === "string" && item.trim()) {
      ids.push(item.trim());
      continue;
    }
    const obj = objetoJson(item);
    const v = obj?.value;
    if (typeof v === "string" && v.trim()) ids.push(v.trim());
  }
  return ids;
}

/** Path `members[value eq "uuid"]` (RFC 7644 §3.5.2) usado em `remove`. */
function idDoPathDeMembro(path: string | undefined): string | null {
  if (!path) return null;
  const m = path.match(/members\s*\[\s*value\s+eq\s+"([^"]+)"\s*\]/i);
  return m ? m[1].trim() : null;
}

/**
 * Extrai as operações de membros de um PATCH (ou, com `ehPut`, de um PUT que
 * manda `members` direto). Operação que não mexe em membros é ignorada: o
 * LUX não tem outro atributo de grupo para atualizar.
 */
export function parseOperacoesGrupo(body: unknown, ehPut = false): ResultadoScim<OperacoesGrupo> {
  const raiz = objetoJson(body);
  if (!raiz) return { ok: false, detalhe: "Payload deve ser um objeto JSON" };

  const ops: OperacoesGrupo = { adicionar: [], remover: [], substituir: null };

  if (ehPut) {
    if (raiz.members === undefined) {
      return { ok: false, detalhe: "PUT de Group exige o atributo members" };
    }
    if (!Array.isArray(raiz.members)) return { ok: false, detalhe: "members deve ser uma lista" };
    ops.substituir = idsDoValor(raiz.members);
    return { ok: true, valor: ops };
  }

  if (!Array.isArray(raiz.Operations)) {
    return { ok: false, detalhe: "Operations deve ser uma lista" };
  }

  for (const item of raiz.Operations) {
    const op = objetoJson(item);
    if (!op) return { ok: false, detalhe: "Cada operacao deve ser um objeto" };
    const nome = String(op.op ?? "").toLowerCase();
    if (!OPERACOES_PATCH.has(nome)) {
      return { ok: false, detalhe: `Operacao ${nome || "(vazia)"} nao suportada` };
    }
    const apontaParaMembros =
      !op.path || /^members$/i.test(String(op.path)) || /^members\s*\[/i.test(String(op.path));
    if (!apontaParaMembros) continue;

    if (nome === "add") {
      ops.adicionar.push(...idsDoValor(op.value));
    } else if (nome === "replace") {
      const vindosDoValue = idsDoValor(op.value);
      ops.substituir = (ops.substituir ?? []).concat(vindosDoValue);
    } else {
      const doPath = idDoPathDeMembro(op.path as string | undefined);
      ops.remover.push(...(doPath ? [doPath] : idsDoValor(op.value)));
    }
  }

  return { ok: true, valor: ops };
}

export interface MudancaDePapel {
  userId: string;
  de: string;
  para: string;
}

/**
 * Calcula as trocas de papel de uma operação de grupo, sem tocar no banco.
 *
 * Regras: quem entra/sai do grupo `admin`/`sdr` recebe ou perde o papel
 * correspondente; sair leva ao papel mínimo (`viewer`), nunca à remoção do
 * membro (deprovisionar é `DELETE /Users`). A última checagem impede que o
 * IdP, por um payload errado, deixe a organização sem nenhum administrador.
 */
export function planejarPapeis(
  papeisAtuais: Record<string, string>,
  ops: OperacoesGrupo,
  papelDoGrupo: string,
): ResultadoScim<MudancaDePapel[]> {
  const finais: Record<string, string> = { ...papeisAtuais };
  const desconhecidos = [...ops.adicionar, ...ops.remover, ...(ops.substituir ?? [])]
    .filter((id) => !(id in papeisAtuais));
  if (desconhecidos.length) {
    return {
      ok: false,
      detalhe: `Membro nao pertence a organizacao: ${[...new Set(desconhecidos)].join(", ")}`,
    };
  }

  if (ops.substituir !== null) {
    for (const id of ops.substituir) finais[id] = papelDoGrupo;
    for (const [id, papel] of Object.entries(finais)) {
      if (papel === papelDoGrupo && !ops.substituir.includes(id)) {
        finais[id] = PAPEL_MINIMO_SCIM;
      }
    }
  }

  for (const id of ops.adicionar) finais[id] = papelDoGrupo;

  for (const id of ops.remover) {
    if (papelDoGrupo === PAPEL_MINIMO_SCIM) {
      return {
        ok: false,
        detalhe: `O grupo ${nomeDoGrupoScim(papelDoGrupo)} e o papel minimo: use DELETE /Users para desprovisionar`,
      };
    }
    if (finais[id] === papelDoGrupo) finais[id] = PAPEL_MINIMO_SCIM;
  }

  const adminsAntes = Object.values(papeisAtuais).filter((p) => p === "admin").length;
  const adminsDepois = Object.values(finais).filter((p) => p === "admin").length;
  if (adminsAntes > 0 && adminsDepois === 0) {
    return { ok: false, detalhe: ERRO_ULTIMO_ADMIN };
  }

  return {
    ok: true,
    valor: Object.entries(finais)
      .filter(([id, papel]) => papeisAtuais[id] !== papel)
      .map(([userId, para]) => ({ userId, de: papeisAtuais[userId], para })),
  };
}
