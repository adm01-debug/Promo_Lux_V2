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
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsPara } from "../_shared/cors.ts";

const BUCKET = "avatars";
const MAX_BYTES = 2 * 1024 * 1024;
const TIPOS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });
  if (req.method !== "POST") return json(req, { error: "method_not_allowed" }, 405);

  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return json(req, { error: "unauthorized" }, 401);

  const url = Deno.env.get("SUPABASE_URL")!;
  const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } },
  });
  const { data: userRes, error: authErr } = await userClient.auth.getUser();
  if (authErr || !userRes?.user) return json(req, { error: "unauthorized" }, 401);
  const uid = userRes.user.id;

  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  let corpo: { action?: string; contentType?: string; base64?: string };
  try {
    corpo = await req.json();
  } catch {
    return json(req, { error: "json_invalido" }, 400);
  }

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

    if (corpo.action !== "upload") return json(req, { error: "action_invalida" }, 400);

    const ext = TIPOS[corpo.contentType ?? ""];
    if (!ext) return json(req, { error: "tipo_nao_suportado" }, 415);
    if (typeof corpo.base64 !== "string" || corpo.base64.length === 0) {
      return json(req, { error: "arquivo_ausente" }, 400);
    }

    let bytes: Uint8Array;
    try {
      const bin = atob(corpo.base64);
      bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    } catch {
      return json(req, { error: "base64_invalido" }, 400);
    }
    if (bytes.byteLength === 0) return json(req, { error: "arquivo_vazio" }, 400);
    if (bytes.byteLength > MAX_BYTES) return json(req, { error: "arquivo_muito_grande" }, 413);
    // O tipo declarado vem do cliente: confere a assinatura real do arquivo.
    const assinaturaOk =
      (ext === "png" && bytes[0] === 0x89 && bytes[1] === 0x50) ||
      (ext === "jpg" && bytes[0] === 0xff && bytes[1] === 0xd8) ||
      (ext === "webp" &&
        bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46);
    if (!assinaturaOk) return json(req, { error: "conteudo_nao_confere_com_tipo" }, 415);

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
      return json(req, { error: "perfil_nao_encontrado" }, 404);
    }

    return json(req, { avatarUrl });
  } catch (erro) {
    console.error("profile_avatar_falhou:", (erro as Error).message);
    return json(req, { error: "falha_ao_processar_avatar" }, 500);
  }
});
