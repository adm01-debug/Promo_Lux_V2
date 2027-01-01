import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.49.4";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { selecionarOrfaos, type Arquivo } from "./regras.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { EntradaPrune } from "./schema.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { corsPara } from "../_shared/cors.ts";
import { BUCKET_ATIVO, copiarParaArquivo, type ClienteStorage } from "./arquivamento.ts";
import { logErro } from "../_shared/log-estruturado.ts";

/**
 * Expurgo do bucket `job-exports` (retencao dos CSVs de exportacao de leads).
 *
 * Motivo: desde que o export passou a gravar o CSV no bucket privado, cada
 * clique deixou um arquivo com nome/telefone/e-mail de lead parado para
 * sempre. O dado em si continua em `scrape_results` (o CSV e derivado e sai
 * de novo em um clique), entao apagar o arquivo antigo nao perde informacao -
 * so encerra a copia esquecida.
 *
 * Por que uma edge function e nao SQL: DELETE em `storage.objects` nao remove
 * o byte do backend. O arquivo tem de sair pela Storage API, com service role.
 *
 * Duas passadas, independentes:
 *   1. RETENCAO - `job_exports` com `file_url` e `created_at` mais velho que a
 *      retencao (padrao 90 dias): copia o objeto para o bucket frio
 *      `job-exports-arquivo`, confere o tamanho, e SO ENTAO apaga o objeto
 *      ativo, carimbando `arquivado_em`/`arquivo_bytes`/`arquivo_objeto` e
 *      marcando a linha como `expired` com `file_url = null`. Falhou a copia,
 *      o arquivo fica (E090: nada apagado sem arquivar).
 *   2. ORFAOS - arquivos no bucket que nao tem linha nenhuma apontando para
 *      eles. O bucket nao tem policy em `storage.objects` e o unico caminho
 *      ate o arquivo e a linha em `job_exports`, logo um orfao e inalcancavel
 *      pela aplicacao: e byte morto segurando dado pessoal. So sao apagados
 *      depois de listar o bucket INTEIRO e ler TODAS as linhas com sucesso, e
 *      apenas se forem mais velhos que a retencao - um upload feito entre a
 *      consulta e a listagem nunca entra na conta.
 *
 * Idempotente: se o objeto sai e o UPDATE falha, a proxima execucao repara
 * (remover objeto inexistente nao da erro) e a linha continua intacta ate la.
 */
const BUCKET = BUCKET_ATIVO;
const LOTE = 500;
const FATIA = 100;
const PAGINA_LIST = 1000;
const PAGINA_DB = 1000;
const MAX_PROFUNDIDADE = 5;
const MAX_ENTRADAS = 50_000;

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  // E108: o pre-voo tem de ser respondido ANTES do gate. O navegador nao manda
  // o cabecalho `Authorization` no OPTIONS; respondendo 401 aqui, o pre-voo
  // falha, a tela nem chega a chamar a funcao e a conferencia semanal
  // (`producao-x-main`) le a funcao como "nao verificada". OPTIONS nao executa
  // nada: so devolve o cabecalho de origem.
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });
  if (!isCronAuthorized(req)) {
    return json(401, { error: "Unauthorized" });
  }
  if (req.method !== "POST") {
    return json(405, { error: "Use POST" });
  }

  const validado = await validarCorpo(req, EntradaPrune, {
    escopo: "prune-job-exports",
    corpoVazioComoObjeto: true,
  });
  if (!validado.ok) return validado.resposta;
  const dias = validado.dados.retencao_dias;
  const simular = validado.dados.dry_run;

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const corte = new Date(Date.now() - dias * 86_400_000).toISOString();

    const retencao = await expurgarPorRetencao(supabase, corte, dias, simular, req);
    const orfaos = await expurgarOrfaos(supabase, corte, dias, simular, req);

    const resultado = {
      ok: retencao.expirados > 0 || orfaos.removidos > 0 || (retencao.candidatos === 0 && orfaos.candidatos === 0),
      dry_run: simular,
      dias,
      retencao,
      orfaos,
    };

    // 500 quando havia trabalho e nada pode ser feito, para o erro aparecer na
    // trilha de `net._http_response` em vez de sumir num 200.
    const nadaFeito = (retencao.candidatos > 0 && retencao.expirados === 0) ||
      (orfaos.candidatos > 0 && orfaos.removidos === 0);
    return json(nadaFeito ? 500 : 200, resultado);
  } catch (e) {
    // O texto do banco/Storage vai so para o log, com a mesma correlacao.
    return respostaDeErro({
      status: 500,
      codigo: "expurgo_falhou",
      mensagem: "Não foi possível concluir o expurgo de exportações.",
      detalheInterno: e,
      escopo: "prune-job-exports",
    });
  }
});

type Cliente = SupabaseClient;

/** Passada 1: linhas vencidas -> apaga o objeto -> marca `expired`. */
async function expurgarPorRetencao(
  supabase: Cliente,
  corte: string,
  dias: number,
  simular: boolean,
  req: Request,
) {
  const { data: linhas, error: leituraErro } = await supabase
    .from("job_exports")
    .select("id, file_url")
    .not("file_url", "is", null)
    .lt("created_at", corte)
    .order("created_at", { ascending: true })
    .limit(LOTE);

  if (leituraErro) throw new Error(`job_exports: ${leituraErro.message}`);

  const candidatos = (linhas ?? []).filter(
    (l): l is { id: string; file_url: string } =>
      typeof l.file_url === "string" && l.file_url.length > 0,
  );
  if (candidatos.length === 0 || simular) {
    return { dias, candidatos: candidatos.length, removidos: 0, expirados: 0, pendentes: candidatos.length, lote_cheio: candidatos.length === LOTE };
  }

  // So marca o que saiu de verdade: zerar `file_url` de um arquivo que
  // continua no bucket apagaria o unico ponteiro para o byte orfao.
  const apagados: string[] = [];
  let erroStorage = "";
  let erroArquivo = "";
  const arquivados: Array<{ id: string; caminho: string; bytes: number }> = [];

  for (let i = 0; i < candidatos.length; i += FATIA) {
    const trecho = candidatos.slice(i, i + FATIA);
    // E090: copia para o bucket frio ANTES de apagar. Se a copia falhar para
    // qualquer item do trecho, o trecho inteiro fica; apagar sem arquivo e a
    // unica coisa que esta funcao nunca pode fazer.
    const copiados: typeof trecho = [];
    for (const linha of trecho) {
      const copia = await copiarParaArquivo(supabase as unknown as ClienteStorage, linha.file_url);
      if ("erro" in copia) {
        erroArquivo = copia.erro;
        console.error(JSON.stringify({ etapa: "arquivo", objeto: linha.file_url, erro: copia.erro }));
        continue;
      }
      copiados.push(linha);
      arquivados.push({ id: linha.id, caminho: linha.file_url, bytes: copia.bytes });
    }
    if (copiados.length === 0) continue;
    const { error: storageErro } = await supabase.storage
      .from(BUCKET)
      .remove(copiados.map((l) => l.file_url));
    if (storageErro) {
      erroStorage = storageErro.message;
      logErro("prune-job-exports", "storage", { detalheInterno: storageErro.message, n: copiados.length }, req);
      continue;
    }
    apagados.push(...copiados.map((l) => l.id));
  }

  let expirados = 0;
  let erroUpdate = "";
  const carimbo = new Date().toISOString();
  for (let i = 0; i < apagados.length; i += FATIA) {
    const trecho = apagados.slice(i, i + FATIA);
    // E090: o carimbo de arquivamento vai junto com a baixa do ponteiro, para
    // nunca existir linha expirada sem prova de que o arquivo foi guardado.
    const porId = new Map(arquivados.filter((a) => trecho.includes(a.id)).map((a) => [a.id, a]));
    for (const id of trecho) {
      const arquivo = porId.get(id);
      if (!arquivo) continue;
      const { error: carimboErro } = await supabase
        .from("job_exports")
        .update({ arquivado_em: carimbo, arquivo_bytes: arquivo.bytes, arquivo_objeto: arquivo.caminho })
        .eq("id", id);
      if (carimboErro) {
        erroArquivo = carimboErro.message;
        console.error(JSON.stringify({ etapa: "job_exports:arquivado", erro: carimboErro.message, id }));
      }
    }
    const { error: updateErro } = await supabase
      .from("job_exports")
      .update({ file_url: null, status: "expired" })
      .in("id", trecho);
    if (updateErro) {
      erroUpdate = updateErro.message;
      logErro("prune-job-exports", "job_exports:update", { detalheInterno: updateErro.message, n: trecho.length }, req);
      continue;
    }
    expirados += trecho.length;
  }

  return {
    dias,
    candidatos: candidatos.length,
    removidos: apagados.length,
    expirados,
    pendentes: candidatos.length - apagados.length,
    lote_cheio: candidatos.length === LOTE,
    erro_storage: erroStorage || undefined,
    erro_update: erroUpdate || undefined,
    // E090: quantos saíram do bucket ativo com copia confirmada no bucket frio.
    arquivados: arquivados.length,
    erro_arquivo: erroArquivo || undefined,
  };
}

type ItemBucket = { name: string; id?: string | null; created_at?: string; updated_at?: string };

/**
 * Passada 2: arquivos sem linha correspondente.
 *
 * Fail-closed: qualquer falha de listagem ou de leitura do banco aborta a
 * varredura inteira com `varredura_ok = false` e ZERO remocoes. Apagar em cima
 * de uma listagem parcial e a unica forma de matar arquivo valido.
 */
async function expurgarOrfaos(
  supabase: Cliente,
  corte: string,
  dias: number,
  simular: boolean,
  req: Request,
) {
  const arquivos: Arquivo[] = [];
  let varreduraOk = true;
  let erro = "";
  let truncado = false;

  async function andar(prefixo: string, profundidade: number): Promise<void> {
    if (profundidade > MAX_PROFUNDIDADE) return;
    let offset = 0;
    while (varreduraOk) {
      const { data, error } = await supabase.storage.from(BUCKET).list(prefixo || undefined, {
        limit: PAGINA_LIST,
        offset,
        sortBy: { column: "name", order: "asc" },
      });
      if (error) {
        varreduraOk = false;
        erro = `storage.list(${prefixo || "/"}): ${error.message}`;
        logErro("prune-job-exports", "storage:list", { detalheInterno: error.message, prefixo }, req);
        return;
      }
      const itens = (data ?? []) as ItemBucket[];
      for (const item of itens) {
        const caminho = prefixo ? `${prefixo}/${item.name}` : item.name;
        // Pasta vem sem `id`; arquivo sempre tem.
        if (!item.id) {
          await andar(caminho, profundidade + 1);
          if (!varreduraOk) return;
          continue;
        }
        const idade = item.created_at ?? item.updated_at ?? new Date().toISOString();
        arquivos.push({ caminho, idade });
        if (arquivos.length >= MAX_ENTRADAS) {
          truncado = true;
          varreduraOk = false;
          return;
        }
      }
      if (itens.length < PAGINA_LIST) return;
      offset += PAGINA_LIST;
    }
  }

  await andar("", 0);

  // Teto atingido tambem aborta: listar so metade e o mesmo que listar nada.
  if (truncado) {
    logErro("prune-job-exports", "storage:list", { detalheInterno: "teto de entradas atingido", max: MAX_ENTRADAS }, req);
    return { dias, varredura_ok: false, arquivos: arquivos.length, candidatos: 0, removidos: 0, erro: "teto de entradas atingido" };
  }
  if (!varreduraOk) {
    return { dias, varredura_ok: false, arquivos: arquivos.length, candidatos: 0, removidos: 0, erro };
  }

  const conhecidos = new Set<string>();
  let logico = 0;
  while (true) {
    const { data, error } = await supabase
      .from("job_exports")
      .select("file_url")
      .not("file_url", "is", null)
      .order("id", { ascending: true })
      .range(logico, logico + PAGINA_DB - 1);
    if (error) {
      logErro("prune-job-exports", "job_exports:orfaos", { detalheInterno: error.message }, req);
      return { dias, varredura_ok: false, arquivos: arquivos.length, candidatos: 0, removidos: 0, erro: `job_exports: ${error.message}` };
    }
    const pagina = data ?? [];
    for (const linha of pagina) {
      if (typeof linha.file_url === "string") conhecidos.add(linha.file_url);
    }
    if (pagina.length < PAGINA_DB) break;
    logico += PAGINA_DB;
  }

  // As travas vivem em `regras.ts` (testadas em __tests__): so arquivo com
  // extensao, sem linha apontando e mais velho que a retencao - arquivo novo
  // nunca entra, mesmo que tenha sobrado de um upload interrompido agora.
  const candidatos = selecionarOrfaos(arquivos, conhecidos, corte, LOTE);

  if (candidatos.length === 0 || simular) {
    return {
      dias,
      varredura_ok: true,
      arquivos: arquivos.length,
      conhecidos: conhecidos.size,
      candidatos: candidatos.length,
      removidos: 0,
      lote_cheio: candidatos.length === LOTE,
    };
  }

  let removidos = 0;
  let erroRemocao = "";
  for (let i = 0; i < candidatos.length; i += FATIA) {
    const trecho = candidatos.slice(i, i + FATIA);
    // E090: orfao tambem e arquivado antes de sair. Sem linha em job_exports,
    // nao ha onde carimbar `arquivado_em`, entao a prova e a propria copia no
    // bucket frio: falhou copiar, o trecho inteiro fica.
    const copiados: string[] = [];
    for (const c of trecho) {
      const copia = await copiarParaArquivo(supabase as unknown as ClienteStorage, c.caminho);
      if ("erro" in copia) {
        erroRemocao = copia.erro;
        console.error(JSON.stringify({ etapa: "arquivo-orfao", objeto: c.caminho, erro: copia.erro }));
        continue;
      }
      copiados.push(c.caminho);
    }
    if (copiados.length === 0) continue;
    const { error: rmErro } = await supabase.storage.from(BUCKET).remove(copiados);
    if (rmErro) {
      erroRemocao = rmErro.message;
      logErro("prune-job-exports", "storage:remove-orfao", { detalheInterno: rmErro.message, n: copiados.length }, req);
      continue;
    }
    removidos += copiados.length;
  }

  return {
    dias,
    varredura_ok: true,
    arquivos: arquivos.length,
    conhecidos: conhecidos.size,
    candidatos: candidatos.length,
    removidos,
    lote_cheio: candidatos.length === LOTE,
    erro: erroRemocao || undefined,
  };
}
