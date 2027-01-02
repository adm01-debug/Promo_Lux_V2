// Exporta os leads de um job de raspagem em CSV, respeitando a RLS do usuario.
// Modo criar:    body { job_id: uuid, status?: "all" | "processed" | "unprocessed" }
// Modo rebaixar: body { export_id: uuid }
// O CSV e gravado no bucket privado job-exports com a service role (o cliente nao
// tem acesso ao bucket) e o caminho fica em job_exports.file_url, alem de voltar
// direto na resposta do modo criar.
import { corsPara } from "../_shared/cors.ts";
import { sanitizeCell } from "../_shared/csv.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { CorpoExportarJob } from "./schema.ts";
import { AVISO_EXPORTACAO_DESLIGADA, exportacaoLiberada } from "../_shared/trava-exportacao.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";

const MAX_ROWS = 20000;
const PAGE = 1000;
const BUCKET = "job-exports";
// Colunas conhecidas do lead primeiro; o resto de raw_data entra depois, na ordem em que aparece.
const KNOWN = ["name", "address", "phone", "website", "email", "rating"];

const json = (status: number, body: unknown, req: Request) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });

const esc = (v: unknown): string => {
  if (v === null || v === undefined) return "";
  const raw = typeof v === "string" ? v : typeof v === "object" ? JSON.stringify(v) : String(v);
  // E050: neutraliza formula antes de escapar as aspas.
  const s = sanitizeCell(raw);
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const slug = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "job";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });
  if (req.method !== "POST") return json(405, { error: "Use POST" }, req);

  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) return json(401, { error: "Authorization ausente" }, req);

  const trace_id = crypto.randomUUID();
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false } },
  );

  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData?.user) return json(401, { error: "Sessao invalida", trace_id }, req);
  const userId = userData.user.id;

  // A service role e usada so para o bucket privado. Se ela faltar, o export nao
  // quebra: o CSV continua saindo na resposta, apenas sem arquivo guardado.
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const service = serviceKey
    ? createClient(Deno.env.get("SUPABASE_URL")!, serviceKey, { auth: { persistSession: false } })
    : null;

  const validado = await validarCorpo(req, CorpoExportarJob, {
    escopo: "export-scrape-job",
    headers: corsPara(req),
    correlacao: trace_id,
  });
  if (!validado.ok) return validado.resposta;
  const body = validado.dados;

  if (!exportacaoLiberada("resultados-de-raspagem")) return json(403, { error: AVISO_EXPORTACAO_DESLIGADA, trace_id }, req);

  // Modo rebaixar: devolve o CSV ja guardado. A RLS de job_exports garante que a
  // linha so aparece para o dono; o objeto em si e lido com a service role.
  const exportId = body.export_id ?? "";
  if (exportId) {
    const { data: exp, error: expErr } = await supabase
      .from("job_exports")
      .select("id, job_id, file_url")
      .eq("id", exportId)
      .maybeSingle();
    if (expErr) respostaDeErro({
      status: 500, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: expErr.message, escopo: "export-scrape-job",
    });
    if (!exp) return json(404, { error: "Exportacao nao encontrada", trace_id }, req);
    const path = typeof exp.file_url === "string" ? exp.file_url : "";
    if (!path) return json(409, { error: "Exportacao sem arquivo guardado - gere o CSV de novo", trace_id }, req);
    // A-006: `file_url` e coluna que o proprio usuario escreve, e o download usa a
    // service role (que ignora RLS do bucket). Sem conferir, dava para apontar a
    // propria linha para o arquivo de outra empresa. So vale o caminho canonico
    // desta linha — o mesmo que o modo criar grava la embaixo.
    const caminhoCanonico = `${userId}/${exp.job_id}/${exportId}.csv`;
    if (path !== caminhoCanonico) {
      logErro("export-scrape-job", "caminho_inesperado", {
        trace_id,
        export_id: exportId,
        motivo: "file_url fora do padrao <user_id>/<job_id>/<export_id>.csv",
      }, req);
      return json(409, { error: "Exportacao com caminho inesperado - gere o CSV de novo", trace_id }, req);
    }
    const { data: file, error: dlErr } = service
      ? await service.storage.from(BUCKET).download(caminhoCanonico)
      : { data: null, error: { message: "SUPABASE_SERVICE_ROLE_KEY ausente no ambiente" } };
    if (dlErr || !file) respostaDeErro({
      status: 500, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: dlErr?.message ?? "Falha ao ler o arquivo", escopo: "export-scrape-job",
    });
    const { data: jobRow } = await supabase.from("scrape_jobs").select("name").eq("id", exp.job_id).maybeSingle();
    const name = `leads-${slug(String(jobRow?.name ?? "job"))}-${new Date().toISOString().slice(0, 10)}.csv`;
    return new Response(file, {
      status: 200,
      headers: {
        ...corsPara(req),
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${name}"`,
        "Access-Control-Expose-Headers": "Content-Disposition, X-Export-Id, X-Trace-Id",
        "X-Export-Id": exportId,
        "X-Trace-Id": trace_id,
      },
    });
  }

  // O schema garante que, sem `export_id`, `job_id` veio e e um uuid.
  const jobId = body.job_id ?? "";
  const filter = body.status;

  const { data: job, error: jobErr } = await supabase
    .from("scrape_jobs")
    .select("id, name, organization_id")
    .eq("id", jobId)
    .maybeSingle();
  if (jobErr) respostaDeErro({
    status: 500, codigo: "consulta_falhou",
    mensagem: "Não foi possível concluir a operação.",
    detalheInterno: jobErr.message, escopo: "export-scrape-job",
  });
  if (!job) return json(404, { error: "Job nao encontrado", trace_id }, req);

  const rows: Record<string, unknown>[] = [];
  let truncated = false;
  for (let from = 0; ; from += PAGE) {
    let q = supabase
      .from("scrape_results")
      .select("id, company_id, processed, raw_data, created_at")
      .eq("job_id", jobId)
      .order("created_at", { ascending: true })
      .range(from, from + PAGE - 1);
    if (filter === "processed") q = q.eq("processed", true);
    if (filter === "unprocessed") q = q.or("processed.is.null,processed.eq.false");
    const { data, error } = await q;
    if (error) {
      return respostaDeErro({
        status: 500,
        codigo: "exportacao_falhou",
        mensagem: "Falha ao gerar o arquivo de exportacao.",
        headers: corsPara(req),
        detalheInterno: error,
        correlacao: trace_id,
        escopo: "export-scrape-job",
      });
    }
    const batch = (data ?? []) as Record<string, unknown>[];
    rows.push(...batch);
    if (batch.length < PAGE) break;
    if (rows.length >= MAX_ROWS) {
      truncated = rows.length > MAX_ROWS || batch.length === PAGE;
      rows.length = MAX_ROWS;
      break;
    }
  }

  const extra: string[] = [];
  const seen = new Set(KNOWN);
  for (const r of rows) {
    const raw = (r.raw_data ?? {}) as Record<string, unknown>;
    for (const k of Object.keys(raw)) {
      if (!seen.has(k)) {
        seen.add(k);
        extra.push(k);
      }
    }
  }
  const cols = [...KNOWN.filter((k) => seen.has(k)), ...extra];
  const head = ["id", "created_at", "processed", "company_id", ...cols];
  const lines = [head.join(";")];
  for (const r of rows) {
    const raw = (r.raw_data ?? {}) as Record<string, unknown>;
    const values = [r.id, r.created_at, r.processed ? "sim" : "nao", r.company_id ?? "", ...cols.map((c) => raw[c])];
    lines.push(values.map(esc).join(";"));
  }
  const csv = "\uFEFF" + lines.join("\r\n") + "\r\n";

  const { data: recorded, error: recErr } = await supabase
    .from("job_exports")
    .insert({
      job_id: jobId,
      user_id: userId,
      organization_id: job.organization_id ?? null,
      format: "csv",
      status: "pending",
      file_url: null,
    })
    .select("id")
    .maybeSingle();
  if (recErr) logErro("export-scrape-job", "job_exports", { trace_id, detalheInterno: recErr.message }, req);

  // Guarda o arquivo no bucket privado: o historico passa a ter o CSV, nao so a linha.
  // Falha de storage nao derruba a resposta - o CSV continua indo no corpo.
  let stored = false;
  const createdId = recorded?.id ? String(recorded.id) : "";
  if (createdId) {
    // A-006: este e o caminho canonico que o modo rebaixar confere.
    const path = `${userId}/${jobId}/${createdId}.csv`;
    const { error: upErr } = service
      ? await service.storage
        .from(BUCKET)
        .upload(path, new Blob([csv], { type: "text/csv; charset=utf-8" }), { upsert: true })
      : { error: { message: "SUPABASE_SERVICE_ROLE_KEY ausente no ambiente" } };
    if (upErr) {
      logErro("export-scrape-job", "storage", { trace_id, detalheInterno: upErr.message }, req);
      await supabase.from("job_exports").update({ status: "failed" }).eq("id", createdId);
    } else {
      const { error: updErr } = await supabase
        .from("job_exports")
        .update({ file_url: path, status: "completed" })
        .eq("id", createdId);
      if (updErr) logErro("export-scrape-job", "job_exports:update", { trace_id, detalheInterno: updErr.message }, req);
      stored = !updErr;
    }
  }

  const filename = `leads-${slug(String(job.name ?? "job"))}-${new Date().toISOString().slice(0, 10)}.csv`;
  return new Response(csv, {
    status: 200,
    headers: {
      ...corsPara(req),
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Access-Control-Expose-Headers":
        "Content-Disposition, X-Export-Id, X-Export-Rows, X-Export-Truncated, X-Export-Recorded, X-Export-Stored, X-Trace-Id",
      "X-Export-Id": createdId,
      "X-Export-Rows": String(rows.length),
      "X-Export-Truncated": truncated ? "1" : "0",
      "X-Export-Recorded": recErr ? "0" : "1",
      "X-Export-Stored": stored ? "1" : "0",
      "X-Trace-Id": trace_id,
    },
  });
});