// Sincronizacao das origens externas para o espelho local.
//
// Decisao do dono (2026-12-07): a origem e a fonte unica, o LUX guarda copia
// somente-leitura. Ver docs/estado/06-fontes-de-entidades.md.
//
// Origens:
//   singu - fornecedores, transportadoras e seus contatos (Singu_V2)
//   dp    - colaboradores e cargos (Departamento_Pessoal_V3)
//
// Auth: header de cron (isCronAuthorized) ou JWT de admin da organizacao com
// o papel `admin`. O sync nao aceita chamada anonima.
//
// Regras que a rotina obedece (todas derivadas da decisao acima):
//  - falha nao zera: se uma pagina da origem falhar, o sync daquela origem
//    termina em `falha` e last_synced_at NAO avanca. A copia anterior continua
//    valida e a tela mostra a idade dela.
//  - exclusao na origem vira removed_at no espelho, nunca DELETE: historico de
//    negocio que aponta para o fornecedor continua legivel.
//  - nada e apagado do espelho por omissao: linha que sumiu da pagina nao e
//    marcada como removida, porque "nao veio nesta pagina" nao e "nao existe".
//    A marca so acontece quando a origem diz que a linha nao existe mais.
//  - o select so pede coluna que a origem tem. Em 2026-12-12 o `suppliers` e o
//    `carriers` do Singu nao tem `raw_data` (o JSON deles e `spa_data`), e pedir
//    a coluna errada derrubava o sync inteiro com 42703. O lote bruto gravado no
//    espelho continua sendo o objeto inteiro da origem (`raw_data: l`), com as
//    colunas que vieram do select mais o `spa_data`.

import {
  createClient,
  type SupabaseClient,
} from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { isCronAuthorized, requestToken } from "../_shared/cron-auth.ts";
import { PRAZO_PADRAO_MS } from "../_shared/fetch-timeout.ts";
import { corsPara } from "../_shared/cors.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { CorpoSyncEspelho } from "./schema.ts";

const json = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });

// Banco sem tipos gerados: o espelho e novo e nao passa pelo `supabase gen
// types`. O alias mantem o client generico coerente entre as funcoes abaixo.
type Db = SupabaseClient;

const PAGE_SIZE = 500;
const MAX_PAGES = 400;
const MAX_TENTATIVAS = 3;

// Origem do Singu: o projeto publica REST com a chave secreta. A URL vem de
// secret porque o ref pode mudar; o fallback e o projeto medido em 2026-12-07.
function singuBase(): { url: string; key: string } {
  const url =
    Deno.env.get("SINGU_SUPABASE_URL") ??
    "https://pgxfvjmuubtbowutlide.supabase.co";
  const key = Deno.env.get("SINGU_SECRET_KEY") ?? "";
  return { url: url.replace(/\/+$/, ""), key };
}

function dpBase(): { url: string; key: string } {
  const url =
    Deno.env.get("DP_SUPABASE_URL") ??
    "https://frjbfeamybqsejlvmqbl.supabase.co";
  const key = Deno.env.get("DP_SECRET_KEY") ?? "";
  return { url: url.replace(/\/+$/, ""), key };
}

class ErroDaOrigem extends Error {}

async function buscar<T>(url: string, key: string, rotulo: string): Promise<T> {
  let ultimo: unknown;
  for (let t = 1; t <= MAX_TENTATIVAS; t++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), PRAZO_PADRAO_MS);
    try {
      const r = await fetch(url, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        signal: ctrl.signal,
      });
      if (!r.ok) {
        throw new ErroDaOrigem(
          `${rotulo}: HTTP ${r.status} ${(await r.text()).slice(0, 200)}`,
        );
      }
      return (await r.json()) as T;
    } catch (e) {
      ultimo = e;
      if (t < MAX_TENTATIVAS)
        await new Promise((ok) => setTimeout(ok, 400 * t));
    } finally {
      clearTimeout(timer);
    }
  }
  throw ultimo instanceof Error ? ultimo : new ErroDaOrigem(String(ultimo));
}

async function paginar<T>(
  montar: (from: number, to: number) => string,
  key: string,
  rotulo: string,
): Promise<T[]> {
  const tudo: T[] = [];
  for (let p = 0; p < MAX_PAGES; p++) {
    const de = p * PAGE_SIZE;
    const ate = de + PAGE_SIZE - 1;
    const lote = await buscar<T[]>(
      montar(de, ate),
      key,
      `${rotulo} [${de}-${ate}]`,
    );
    tudo.push(...lote);
    if (lote.length < PAGE_SIZE) return tudo;
  }
  throw new ErroDaOrigem(
    `${rotulo}: passou de ${MAX_PAGES} paginas, sync abortado`,
  );
}

type Linha = Record<string, unknown>;

interface Resumo {
  origem: string;
  tabela: string;
  lidos: number;
  gravados: number;
  removidos: number;
}

async function gravar(
  db: Db,
  tabela: string,
  origem: string,
  linhas: Linha[],
): Promise<number> {
  if (linhas.length === 0) return 0;
  let gravados = 0;
  for (let i = 0; i < linhas.length; i += 200) {
    const lote = linhas.slice(i, i + 200).map((l) => ({
      ...l,
      origin_key: origem,
      synced_at: new Date().toISOString(),
    }));
    const { error } = await db.from(tabela).upsert(lote as never, {
      onConflict: "origin_key,external_id",
    });
    if (error) throw new Error(`${tabela}: ${error.message}`);
    gravados += lote.length;
  }
  return gravados;
}

// Contatos do Singu chegam sem nome completo; o nome mora em first/last.
function nomeDoContato(c: Linha): string {
  const partes = [c.first_name, c.last_name]
    .map((p) => (typeof p === "string" ? p.trim() : ""))
    .filter(Boolean);
  return partes.length > 0 ? partes.join(" ") : "Sem nome";
}

function cnpjLimpo(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const d = v.replace(/\D/g, "");
  return d.length === 14 ? d : null;
}

function texto(v: unknown): string | null {
  return typeof v === "string" && v.trim() !== "" ? v.trim() : null;
}

async function sincronizarSingu(db: Db): Promise<Resumo[]> {
  const { url, key } = singuBase();
  if (!key)
    throw new ErroDaOrigem(
      "SINGU_SECRET_KEY ausente: sync nao pode rodar sem credencial",
    );

  const resumos: Resumo[] = [];
  const empresasPorId = new Map<string, Linha>();

  async function carregarEmpresas(ids: string[]): Promise<void> {
    const faltando = ids.filter((id) => !empresasPorId.has(id));
    for (let i = 0; i < faltando.length; i += 100) {
      const bloco = faltando.slice(i, i + 100);
      const filtro = `in.(${bloco.join(",")})`;
      const linhas = await paginar<Linha>(
        (de, ate) =>
          `${url}/rest/v1/companies?select=id,nome_crm,razao_social,nome_fantasia,cnpj,website,ramo_atividade,status,deleted_at,updated_at&id=${filtro}&order=id.asc&limit=${ate - de + 1}&offset=${de}`,
        key,
        "companies",
      );
      for (const l of linhas) empresasPorId.set(String(l.id), l);
    }
  }

  const camposEmpresa = (e: Linha | undefined) => {
    const raw = e ?? {};
    return {
      name:
        texto(raw.nome_crm) ??
        texto(raw.razao_social) ??
        texto(raw.nome_fantasia) ??
        "Sem nome",
      trade_name: texto(raw.nome_fantasia),
      cnpj: cnpjLimpo(raw.cnpj),
      website: texto(raw.website),
      sector: texto(raw.ramo_atividade),
      // `companies` do Singu nao tem e-mail nem telefone: esses campos vivem em
      // `contacts`, copiados em mirror_contacts. Pedi-los aqui devolvia 42703.
      email: null,
      phone: null,
      origin_updated_at: texto(raw.updated_at),
      removed_at: raw.deleted_at ? String(raw.deleted_at) : null,
    };
  };

  // ---- fornecedores -------------------------------------------------------
  {
    const linhas = await paginar<Linha>(
      (de, ate) =>
        `${url}/rest/v1/suppliers?select=id,company_id,categoria,tipo_fornecedor,homologado,data_homologacao,score_geral,prazo_entrega_medio,pedido_minimo,forma_pagamento,prazo_pagamento,tem_integracao,spa_data,updated_at&order=id.asc&limit=${ate - de + 1}&offset=${de}`,
      key,
      "suppliers",
    );
    await carregarEmpresas(
      linhas.map((l) => String(l.company_id)).filter(Boolean),
    );
    const prontas = linhas.map((l) => ({
      external_id: l.id,
      company_id: l.company_id,
      ...camposEmpresa(empresasPorId.get(String(l.company_id))),
      categoria: texto(l.categoria),
      tipo_fornecedor: texto(l.tipo_fornecedor),
      homologado: l.homologado === true,
      data_homologacao: texto(l.data_homologacao),
      score_geral: typeof l.score_geral === "number" ? l.score_geral : null,
      prazo_entrega_medio: texto(l.prazo_entrega_medio),
      pedido_minimo: texto(l.pedido_minimo),
      forma_pagamento: texto(l.forma_pagamento),
      prazo_pagamento: texto(l.prazo_pagamento),
      tem_integracao: l.tem_integracao === true,
      raw_data: l,
    }));
    const gravados = await gravar(db, "mirror_suppliers", "singu", prontas);
    const removidos = prontas.filter((p) => p.removed_at).length;
    resumos.push({
      origem: "singu",
      tabela: "mirror_suppliers",
      lidos: linhas.length,
      gravados,
      removidos,
    });
  }

  // ---- transportadoras ----------------------------------------------------
  {
    const linhas = await paginar<Linha>(
      (de, ate) =>
        `${url}/rest/v1/carriers?select=id,company_id,tipo_transporte,estados_atendidos,cidades_atendidas,prazo_por_trecho,tipo_frete,transportadora_validada,data_validacao,homologado,score_geral,observacoes,spa_data,updated_at&order=id.asc&limit=${ate - de + 1}&offset=${de}`,
      key,
      "carriers",
    );
    await carregarEmpresas(
      linhas.map((l) => String(l.company_id)).filter(Boolean),
    );
    const prontas = linhas.map((l) => ({
      external_id: l.id,
      company_id: l.company_id,
      ...camposEmpresa(empresasPorId.get(String(l.company_id))),
      tipo_transporte: texto(l.tipo_transporte),
      estados_atendidos: texto(l.estados_atendidos),
      cidades_atendidas: texto(l.cidades_atendidas),
      prazo_por_trecho: texto(l.prazo_por_trecho),
      tipo_frete: texto(l.tipo_frete),
      transportadora_validada: l.transportadora_validada === true,
      data_validacao: texto(l.data_validacao),
      homologado: l.homologado === true,
      score_geral: typeof l.score_geral === "number" ? l.score_geral : null,
      observacoes: texto(l.observacoes),
      raw_data: l,
    }));
    const gravados = await gravar(db, "mirror_carriers", "singu", prontas);
    const removidos = prontas.filter((p) => p.removed_at).length;
    resumos.push({
      origem: "singu",
      tabela: "mirror_carriers",
      lidos: linhas.length,
      gravados,
      removidos,
    });
  }

  // ---- contatos (so os de fornecedor ou transportadora) -------------------
  // O espelho e de fornecedor e transportadora. Contato de cliente nao entra:
  // seriam 2.945 linhas de contato de prospeccao que o LUX nao usa, e dado
  // pessoal so deve ser copiado quando ha finalidade.
  {
    const vinculos = new Map<string, "fornecedor" | "transportadora">();
    const { data: sup } = await db
      .from("mirror_suppliers")
      .select("company_id");
    const { data: car } = await db.from("mirror_carriers").select("company_id");
    for (const r of (sup ?? []) as { company_id: string }[])
      vinculos.set(r.company_id, "fornecedor");
    for (const r of (car ?? []) as { company_id: string }[])
      vinculos.set(r.company_id, "transportadora");

    const ids = [...vinculos.keys()];
    const contatos: Linha[] = [];
    for (let i = 0; i < ids.length; i += 100) {
      const bloco = ids.slice(i, i + 100);
      const parte = await paginar<Linha>(
        (de, ate) =>
          `${url}/rest/v1/contacts?select=id,company_id,first_name,last_name,cargo,departamento,source,email,phone,updated_at&company_id=in.(${bloco.join(",")})&order=id.asc&limit=${ate - de + 1}&offset=${de}`,
        key,
        "contacts",
      );
      contatos.push(...parte);
    }

    const prontos = contatos.map((c) => ({
      external_id: c.id,
      company_id: c.company_id,
      full_name: nomeDoContato(c),
      email: texto(c.email),
      phone: texto(c.phone),
      cargo: texto(c.cargo),
      departamento: texto(c.departamento),
      entity_kind: vinculos.get(String(c.company_id)) ?? null,
      source: texto(c.source),
      origin_updated_at: texto(c.updated_at),
      removed_at: null,
      raw_data: c,
    }));
    const gravados = await gravar(db, "mirror_contacts", "singu", prontos);
    resumos.push({
      origem: "singu",
      tabela: "mirror_contacts",
      lidos: contatos.length,
      gravados,
      removidos: 0,
    });
  }

  return resumos;
}

async function sincronizarDp(db: Db): Promise<Resumo[]> {
  const { url, key } = dpBase();
  if (!key)
    throw new ErroDaOrigem(
      "DP_SECRET_KEY ausente: sync do departamento pessoal nao pode rodar",
    );

  // Sem CPF, sem salario, sem dado bancario: a copia existe para a tela saber
  // quem e de qual area, nao para RH.
  const linhas = await paginar<Linha>(
    (de, ate) =>
      `${url}/rest/v1/colaboradores?select=id,nome_completo,email,cargo,cargo_id,departamento,status,data_admissao,updated_at&order=id.asc&limit=${ate - de + 1}&offset=${de}`,
    key,
    "colaboradores",
  );

  const prontos = linhas.map((c) => ({
    external_id: c.id,
    full_name: texto(c.nome_completo) ?? "Sem nome",
    email: texto(c.email),
    cargo: texto(c.cargo),
    cargo_id: typeof c.cargo_id === "string" ? c.cargo_id : null,
    departamento: texto(c.departamento),
    status: texto(c.status),
    data_admissao: texto(c.data_admissao),
    origin_updated_at: texto(c.updated_at),
    removed_at: null,
    raw_data: c,
  }));

  const gravados = await gravar(db, "mirror_employees", "dp", prontos);
  return [
    {
      origem: "dp",
      tabela: "mirror_employees",
      lidos: linhas.length,
      gravados,
      removidos: 0,
    },
  ];
}

async function marcarEstado(
  db: Db,
  origem: string,
  status: "ok" | "parcial" | "falha",
  mensagem: string | null,
  linhas: number | null,
): Promise<void> {
  const agora = new Date().toISOString();
  // last_synced_at so avanca em `ok`: falha no meio nao rebaixa a copia valida.
  const patch: Record<string, unknown> = {
    last_status: status,
    last_message: mensagem,
    last_rows: linhas,
    updated_at: agora,
  };
  if (status === "ok") patch.last_synced_at = agora;
  const { error } = await db
    .from("mirror_origins")
    .update(patch)
    .eq("key", origem);
  if (error) throw new Error(`mirror_origins: ${error.message}`);
}

async function autorizar(req: Request): Promise<boolean> {
  if (isCronAuthorized(req)) return true;
  const token = requestToken(req);
  if (!token) return false;
  try {
    const db = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { global: { headers: { Authorization: `Bearer ${token}` } } },
    );
    const { data, error } = await db.auth.getUser(token);
    if (error || !data.user) return false;
    const { data: papel } = await db
      .from("user_roles")
      .select("role")
      .eq("user_id", data.user.id)
      .eq("role", "admin")
      .maybeSingle();
    return Boolean(papel);
  } catch {
    return false;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response("ok", { headers: corsPara(req) });
  if (req.method !== "POST")
    return json(req, { error: "metodo nao suportado" }, 405);

  if (!(await autorizar(req))) {
    return json(req, { error: "sem permissao para sincronizar" }, 401);
  }

  const r = await validarCorpo(req, CorpoSyncEspelho, {
    escopo: "sync-espelho",
    headers: corsPara(req),
    corpoVazioComoObjeto: true,
  });
  if (!r.ok) return r.resposta;
  const alvo = r.dados.origem;

  const db = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const resumos: Resumo[] = [];
  const falhas: { origem: string; erro: string }[] = [];

  const alvos: string[] = alvo === "todas" ? ["singu", "dp"] : [alvo];

  for (const origem of alvos) {
    try {
      if (origem === "singu") resumos.push(...(await sincronizarSingu(db)));
      else if (origem === "dp") resumos.push(...(await sincronizarDp(db)));
      else throw new ErroDaOrigem(`origem desconhecida: ${origem}`);

      const total = resumos
        .filter((r) => r.origem === origem)
        .reduce((soma, r) => soma + r.gravados, 0);
      await marcarEstado(db, origem, "ok", null, total);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      logErro(
        "sync-espelho",
        "origem_falhou",
        { origem, detalheInterno: msg },
        req,
      );
      falhas.push({ origem, erro: msg });
      try {
        await marcarEstado(db, origem, "falha", msg.slice(0, 500), null);
      } catch {
        // se nem o estado gravar, a resposta ainda reporta a falha
      }
    }
  }

  return json(
    req,
    {
      ok: falhas.length === 0,
      origens: alvos,
      resumos,
      falhas,
    },
    falhas.length === 0 ? 200 : 502,
  );
});
