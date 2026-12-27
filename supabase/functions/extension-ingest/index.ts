// Ingestao de perfis do LinkedIn vindos da extensao do Chrome (gap G10).
//
// A extensao roda no navegador do operador e nao tem sessao Supabase: ela manda
// uma API key da organizacao no header `X-API-Key` (mesma tabela `api_keys` e
// mesma RPC `authenticate_api_key` da API publica, entao quota, expiracao e
// revogacao valem igual). O scope exigido e `extension`; `write` tambem passa,
// porque a chave de integracao generica ja cria empresas pela API publica.
//
// O que esta funcao faz em UM round-trip:
//   1) valida o payload capturado pela extensao;
//   2) acha ou cria a empresa pelo `linkedin_url` (ou pelo site, se nao houver);
//   3) acha ou cria o stakeholder pelo `linkedin_url` dentro da empresa;
//   4) devolve ids + se cada um foi criado agora.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { corsPara } from "../_shared/cors.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { novaCorrelacao } from "../_shared/erro-resposta.ts";
import { validarCorpoCompat } from "../_shared/contrato-compat.ts";
import {
  resolverVersao,
  type PoliticaDeVersao,
} from "../_shared/contrato-versao.ts";
import { inferirSenioridade, normalizarPerfil } from "./normalize.ts";
import { PerfilLinkedInSchema } from "./schema.ts";

/**
 * v1 = o corpo de erro que a extensao instalada hoje le
 * (`{"error":"Payload invalido","issues":[...]}` com status 400). v2 = o
 * formato unico (422 com `fields`). Quem nao pede versao fica na v1, que sai
 * com `Deprecation`/`Sunset` ate a extensao em campo migrar.
 */
const POLITICA_CONTRATO: PoliticaDeVersao = {
  suportadas: ["v1", "v2"],
  padrao: "v1",
  descontinuadas: {
    v1: {
      desde: "2026-12-25",
      sunset: "Wed, 01 Jul 2026 00:00:00 GMT",
      substituta: "v2",
      documentacao:
        "https://github.com/adm01-debug/Promo_Lux_V2/blob/main/docs/contrato-de-entrada.md",
    },
  },
};

const SCOPE_EXTENSAO = "extension";
const SCOPE_GENERICO = "write";
const TABELA_EMPRESA = "companies";
const TABELA_PESSOA = "stakeholders";

function json(
  body: unknown,
  status: number,
  req: Request,
  extra: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json", ...extra },
  });
}

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(input),
  );
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

interface ChaveAutenticada {
  keyId: string;
  userId: string;
  organizationId: string;
  scopes: string[];
}

/**
 * Autentica a API key e devolve o escopo da organizacao.
 *
 * `authenticate_api_key` e a unica autoridade de 401/429 aqui: ela valida a
 * chave, marca `last_used_at` e aplica a quota da hora numa RPC atomica. O
 * caminho legado (`verify_api_key` + `check_api_key_rate_limit`) existe porque
 * uma instancia sem a migration da RPC nova quebraria a extensao inteira.
 */
async function autenticar(
  admin: ReturnType<typeof createClient>,
  keyHash: string,
): Promise<{
  chave: ChaveAutenticada | null;
  rateLimit: { allowed: boolean; resetAt: string | null };
}> {
  const { data, error } = await admin.rpc("authenticate_api_key", {
    _key_hash: keyHash,
  });
  if (error) throw error;
  const linha = (data ?? [])[0] as
    | {
        key_id?: string;
        user_id?: string;
        scopes?: string[] | null;
        organization_id?: string | null;
        allowed?: boolean | null;
        reset_at?: string | null;
      }
    | undefined;
  if (!linha?.key_id || !linha.user_id || !linha.organization_id) {
    return { chave: null, rateLimit: { allowed: true, resetAt: null } };
  }
  return {
    chave: {
      keyId: linha.key_id,
      userId: linha.user_id,
      organizationId: linha.organization_id,
      scopes: linha.scopes ?? [],
    },
    rateLimit: {
      allowed: linha.allowed !== false,
      resetAt: linha.reset_at ?? null,
    },
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response("ok", { headers: corsPara(req) });
  if (req.method !== "POST") return json({ error: "Use POST" }, 405, req);

  const correlacao = novaCorrelacao();
  const apiKey = req.headers.get("x-api-key");
  if (!apiKey) return json({ error: "Missing X-API-Key header" }, 401, req);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceRole) {
    logErro("extension-ingest", "ambiente sem SUPABASE_URL/SERVICE_ROLE_KEY", {
      correlacao,
    });
    return json({ error: "Servidor sem configuracao" }, 503, req);
  }

  const admin = createClient(url, serviceRole, {
    auth: { persistSession: false },
  });

  try {
    const { chave, rateLimit } = await autenticar(
      admin,
      await sha256Hex(apiKey),
    );
    if (!chave) return json({ error: "Invalid or expired API key" }, 401, req);

    const temEscopo =
      chave.scopes.includes(SCOPE_EXTENSAO) ||
      chave.scopes.includes(SCOPE_GENERICO);
    if (!temEscopo) {
      return json(
        {
          error: `API key lacks '${SCOPE_EXTENSAO}' scope`,
          scopes: chave.scopes,
        },
        403,
        req,
      );
    }
    if (!rateLimit.allowed) {
      const retryAfter = rateLimit.resetAt
        ? Math.max(
            1,
            Math.ceil((Date.parse(rateLimit.resetAt) - Date.now()) / 1000),
          )
        : 3600;
      return json({ error: "Rate limit exceeded" }, 429, req, {
        "Retry-After": String(retryAfter),
      });
    }

    const versaoPedida = resolverVersao(req, POLITICA_CONTRATO, {
      escopo: "extension-ingest",
      headers: corsPara(req),
    });
    if (!versaoPedida.ok) return versaoPedida.resposta;

    const validacao = await validarCorpoCompat(req, PerfilLinkedInSchema, {
      versao: versaoPedida.versao,
      politica: POLITICA_CONTRATO,
      escopo: "extension-ingest",
      headers: corsPara(req),
      // v1: mesma forma de antes — `issues` em lista de texto, status 400.
      legado: (fields) => ({
        status: 400,
        body: {
          error: "Payload invalido",
          issues: fields.map((c) => `${c.field}: ${c.message}`),
        },
      }),
      legadoJsonInvalido: () => ({
        status: 400,
        body: { error: "JSON invalido" },
      }),
    });
    if (!validacao.ok) return validacao.resposta;

    const perfil = normalizarPerfil(validacao.dados);

    const { data: empresaExistente, error: erroBusca } = await admin
      .from(TABELA_EMPRESA)
      .select("id,linkedin_url,name")
      .eq("organization_id", chave.organizationId)
      .is("deleted_at", null)
      .or(
        [
          perfil.empresaLinkedinUrl
            ? `linkedin_url.eq.${perfil.empresaLinkedinUrl}`
            : null,
          perfil.empresaDominio
            ? `website.ilike.%${perfil.empresaDominio}%`
            : null,
        ]
          .filter(Boolean)
          .join(",") || "id.is.null",
      )
      .limit(1)
      .maybeSingle();
    if (erroBusca) throw erroBusca;

    let empresaId = empresaExistente?.id ?? null;
    let empresaCriada = false;

    if (!empresaId) {
      const { data: nova, error: erroInsert } = await admin
        .from(TABELA_EMPRESA)
        .insert({
          organization_id: chave.organizationId,
          user_id: chave.userId,
          name: perfil.empresaNome ?? perfil.nome,
          source: "linkedin_extension",
          linkedin_url: perfil.empresaLinkedinUrl,
          website: perfil.empresaDominio,
          sector: perfil.empresaSetor,
          employees: perfil.empresaPorte,
          location: perfil.localizacao,
          description: perfil.sobre,
          raw_data: {
            origem: "chrome_extension",
            capturado_em: validacao.perfil.captured_at ?? null,
          },
        })
        .select("id")
        .single();
      if (erroInsert) {
        // A unique (organization_id, name, source) protege contra duas abas
        // enviando a mesma empresa ao mesmo tempo; nesse caso reaproveita.
        const { data: porNome } = await admin
          .from(TABELA_EMPRESA)
          .select("id")
          .eq("organization_id", chave.organizationId)
          .eq("name", perfil.empresaNome ?? perfil.nome)
          .eq("source", "linkedin_extension")
          .maybeSingle();
        if (!porNome?.id) throw erroInsert;
        empresaId = porNome.id;
      } else {
        empresaId = nova.id;
        empresaCriada = true;
      }
    }

    const { data: pessoaExistente, error: erroPessoa } = await admin
      .from(TABELA_PESSOA)
      .select("id")
      .eq("organization_id", chave.organizationId)
      .eq("linkedin_url", perfil.linkedinUrl)
      .is("deleted_at", null)
      .limit(1)
      .maybeSingle();
    if (erroPessoa) throw erroPessoa;

    let pessoaId = pessoaExistente?.id ?? null;
    let pessoaCriada = false;

    if (pessoaId) {
      const { error: erroUpdate } = await admin
        .from(TABELA_PESSOA)
        .update({
          full_name: perfil.nome,
          role: perfil.cargo,
          seniority: inferirSenioridade(perfil.cargo),
          linkedin_url: perfil.linkedinUrl,
          avatar_url: perfil.avatarUrl,
          company_id: empresaId,
          source: "linkedin_extension",
          raw_data: {
            origem: "chrome_extension",
            capturado_em: validacao.perfil.captured_at ?? null,
          },
        })
        .eq("id", pessoaId)
        .eq("organization_id", chave.organizationId);
      if (erroUpdate) throw erroUpdate;
    } else {
      const { data: nova, error: erroInsert } = await admin
        .from(TABELA_PESSOA)
        .insert({
          organization_id: chave.organizationId,
          user_id: chave.userId,
          company_id: empresaId,
          full_name: perfil.nome,
          role: perfil.cargo,
          seniority: inferirSenioridade(perfil.cargo),
          linkedin_url: perfil.linkedinUrl,
          avatar_url: perfil.avatarUrl,
          source: "linkedin_extension",
          notes: perfil.localizacao,
          raw_data: {
            origem: "chrome_extension",
            capturado_em: validacao.perfil.captured_at ?? null,
          },
        })
        .select("id")
        .single();
      if (erroInsert) throw erroInsert;
      pessoaId = nova.id;
      pessoaCriada = true;
    }

    return json(
      {
        ok: true,
        company_id: empresaId,
        company_created: empresaCriada,
        stakeholder_id: pessoaId,
        stakeholder_created: pessoaCriada,
        linkedin_url: perfil.linkedinUrl,
      },
      200,
      req,
    );
  } catch (e) {
    logErro("extension-ingest", e instanceof Error ? e.message : String(e), {
      correlacao,
    });
    return json({ error: "Falha ao gravar o perfil", correlacao }, 500, req);
  }
});
