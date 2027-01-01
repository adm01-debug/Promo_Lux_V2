// Avatar de perfil (F25).
//
// Por que uma edge function e nao upload direto do navegador: o bucket
// `avatars` nao tem policy em `storage.objects` (ver a migration
// 20261216040000). O navegador nao tem permissao para escrever la; quem escreve
// aqui e o `service_role`, que nunca chega ao cliente.
//
// Contrato:
//   POST {action:"upload", contentType, base64}  -> {avatarUrl}
//   POST {action:"remove"}                        -> {removed:true}
// Sempre atua sobre o usuario do proprio JWT: nenhum id vem do corpo.
//
// O caminho e fixo (`<uid>/avatar.<ext>`), com limpeza das outras extensoes
// antes de gravar - assim trocar PNG por JPG nao deixa arquivo orfao no bucket.
import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { corsPara } from "../_shared/cors.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { EntradaAvatar, TIPOS } from "./schema.ts";

const BUCKET = "avatars";
const MAX_BYTES = 2 * 1024 * 1024;

const E = (req: Request, status: number, codigo: string, mensagem: string, detalhe?: unknown) => {
  if (status >= 500) logErro("profile-avatar", codigo, { status, detalheInterno: detalhe instanceof Error ? detalhe.message : detalhe }, req);
  return respostaDeErro({ status, codigo, mensagem, headers: corsPara(req), escopo: "profile-avatar", detalheInterno: detalhe });
};

function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });
  if (req.method !== "POST") return E(req, 405, "metodo_nao_permitido", "metodo_nao_permitido");

  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return E(req, 401, "nao_autorizado", "unauthorized");

  const url = Deno.env.get("SUPABASE_URL")!;
  const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } },
  });
  const { data: userRes, error: authErr } = await userClient.auth.getUser();
  if (authErr || !userRes?.user) return E(req, 401, "nao_autorizado", "unauthorized");
  const uid = userRes.user.id;

  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  const validado = await validarCorpo(req, EntradaAvatar, {
    escopo: "profile-avatar",
    headers: corsPara(req),
  });
  if (!validado.ok) return validado.resposta;
  const corpo = validado.dados;

  try {
    if (corpo.action === "remove") {
      const { data: existentes } = await admin.storage.from(BUCKET).list(uid);
      if (existentes && existentes.length > 0) {
        await admin.storage.from(BUCKET).remove(existentes.map((a) => `${uid}/${a.name}`));
      }
      const { error: updErr } = await admin
        .from("profiles")
        .update({ avatar_url: null })
        .eq("id", uid);
      if (updErr) throw updErr;
      return json(req, { removed: true });
    }

    const ext = TIPOS[corpo.contentType];

    let bytes: Uint8Array;
    try {
      const bin = atob(corpo.base64);
      bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    } catch {
      return E(req, 400, "base64_invalido", "base64_invalido");
    }
    if (bytes.byteLength === 0) return E(req, 400, "arquivo_vazio", "arquivo_vazio");
    if (bytes.byteLength > MAX_BYTES) return E(req, 413, "arquivo_muito_grande", "arquivo_muito_grande");
    // O tipo declarado vem do cliente: confere a assinatura real do arquivo.
    const assinaturaOk =
      (ext === "png" && bytes[0] === 0x89 && bytes[1] === 0x50) ||
      (ext === "jpg" && bytes[0] === 0xff && bytes[1] === 0xd8) ||
      (ext === "webp" &&
        bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46);
    if (!assinaturaOk) return E(req, 415, "tipo_divergente", "conteudo_nao_confere_com_tipo");

    // Limpa as outras extensoes para o caminho antigo nao virar orfao.
    const { data: existentes } = await admin.storage.from(BUCKET).list(uid);
    const caminho = `${uid}/avatar.${ext}`;
    const sobrando = (existentes ?? [])
      .map((a) => `${uid}/${a.name}`)
      .filter((p) => p !== caminho);
    if (sobrando.length > 0) await admin.storage.from(BUCKET).remove(sobrando);

    const { error: upErr } = await admin.storage
      .from(BUCKET)
      .upload(caminho, bytes, { upsert: true, contentType: corpo.contentType, cacheControl: "3600" });
    if (upErr) throw upErr;

    const { data: pub } = admin.storage.from(BUCKET).getPublicUrl(caminho);
    const avatarUrl = `${pub.publicUrl}?v=${Date.now()}`;

    const { data: atualizado, error: dbErr } = await admin
      .from("profiles")
      .update({ avatar_url: avatarUrl })
      .eq("id", uid)
      .select("id");
    if (dbErr) throw dbErr;
    if (!atualizado || atualizado.length === 0) {
      return E(req, 404, "perfil_nao_encontrado", "perfil_nao_encontrado");
    }

    return json(req, { avatarUrl });
  } catch (erro) {
    return E(req, 500, "falha_ao_processar_avatar", "Falha ao processar o avatar.", erro);
  }
});
