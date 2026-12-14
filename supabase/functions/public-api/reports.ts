// Relatorios agregados da API publica (gap F8: "endpoint de relatorios").
//
// A UI ja exporta estes numeros em PDF/CSV/Excel (`src/lib/exportAnalytics*`),
// mas quem integra por API nao tinha como pedir o mesmo recorte sem baixar a
// base inteira e somar do lado dele. Aqui os relatorios saem prontos, sempre
// escopados pela organizacao da chave.
//
// Regras:
//   * leitura paginada: o PostgREST devolve no maximo 1000 linhas por request,
//     entao somar so a primeira pagina daria numero errado em base grande;
//   * nenhuma escrita: relatorio e somente leitura, o rate limit da chave ja
//     foi cobrado pelo chamador;
//   * mesma nomenclatura de coluna do export do app (companies.sector,
//     campaigns.sent, workflows.leads_processed...), para os dois caminhos
//     nunca divergirem de significado.
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

export const RELATORIOS = [
  "summary",
  "funnel",
  "sectors",
  "sources",
  "campaigns",
  "scrapes",
  "workflows",
] as const;

export type Relatorio = (typeof RELATORIOS)[number];

type Linha = Record<string, unknown>;

const PASSO = 1000;
const LIMITE_LINHAS = 200_000;

function num(valor: unknown): number {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : 0;
}

function texto(valor: unknown, vazio: string): string {
  return typeof valor === "string" && valor.trim().length > 0 ? valor : vazio;
}

function taxa(parte: number, todo: number): number {
  if (todo <= 0) return 0;
  return Math.round((parte / todo) * 1000) / 10;
}

async function lerTudo(
  client: SupabaseClient,
  tabela: string,
  colunas: string,
  orgColuna: "organization_id" | "user_id",
  orgValor: string,
): Promise<{ linhas: Linha[]; erro: string | null }> {
  const linhas: Linha[] = [];
  for (let inicio = 0; ; inicio += PASSO) {
    const { data, error } = await client
      .from(tabela)
      .select(colunas)
      .eq(orgColuna, orgValor)
      .range(inicio, inicio + PASSO - 1);
    if (error) return { linhas, erro: error.message };
    const lote = (data ?? []) as unknown as Linha[];
    linhas.push(...lote);
    if (lote.length < PASSO) break;
    if (linhas.length >= LIMITE_LINHAS) {
      return { linhas, erro: "volume alto demais para este relatorio; use os filtros da API de listagem" };
    }
  }
  return { linhas, erro: null };
}

export interface ResultadoRelatorio {
  data: Record<string, unknown> | null;
  erro: string | null;
}

const COLUNAS = {
  companies: "sector, ipc_score, enriched, source",
  campaigns: "name, prospects, sent, opened, replied, meetings",
  scrape_jobs: "status, results_count",
  workflows: "status, leads_processed, leads_qualified, success_rate",
} as const;

export async function gerarRelatorio(
  client: SupabaseClient,
  nome: Relatorio,
  orgColuna: "organization_id" | "user_id",
  orgValor: string,
): Promise<ResultadoRelatorio> {
  const empresas = nome === "sectors" || nome === "sources" || nome === "summary"
    ? await lerTudo(client, "companies", COLUNAS.companies, orgColuna, orgValor)
    : { linhas: [] as Linha[], erro: null };

  const campanhas = nome === "funnel" || nome === "campaigns" || nome === "summary"
    ? await lerTudo(client, "campaigns", COLUNAS.campaigns, orgColuna, orgValor)
    : { linhas: [] as Linha[], erro: null };

  const raspagens = nome === "scrapes" || nome === "summary"
    ? await lerTudo(client, "scrape_jobs", COLUNAS.scrape_jobs, orgColuna, orgValor)
    : { linhas: [] as Linha[], erro: null };

  const workflows = nome === "workflows" || nome === "summary"
    ? await lerTudo(client, "workflows", COLUNAS.workflows, orgColuna, orgValor)
    : { linhas: [] as Linha[], erro: null };

  const erro = empresas.erro ?? campanhas.erro ?? raspagens.erro ?? workflows.erro;
  if (erro) return { data: null, erro };

  const geradoEm = new Date().toISOString();

  if (nome === "summary") {
    const scores = empresas.linhas.map((c) => num(c.ipc_score)).filter((s) => s > 0);
    const ipcMedio = scores.length > 0
      ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
      : 0;
    const leadsProcessados = workflows.linhas.reduce((a, w) => a + num(w.leads_processed), 0);
    const leadsQualificados = workflows.linhas.reduce((a, w) => a + num(w.leads_qualified), 0);
    return {
      data: {
        gerado_em: geradoEm,
        empresas: {
          total: empresas.linhas.length,
          enriquecidas: empresas.linhas.filter((c) => c.enriched === true).length,
          ipc_medio: ipcMedio,
          sem_setor: empresas.linhas.filter((c) => texto(c.sector, "").length === 0).length,
        },
        raspagens: {
          total: raspagens.linhas.length,
          concluidas: raspagens.linhas.filter((r) => r.status === "completed").length,
          resultados: raspagens.linhas.reduce((a, r) => a + num(r.results_count), 0),
        },
        workflows: {
          total: workflows.linhas.length,
          leads_processados: leadsProcessados,
          leads_qualificados: leadsQualificados,
          taxa_qualificacao: taxa(leadsQualificados, leadsProcessados),
        },
        campanhas: {
          total: campanhas.linhas.length,
          prospects: campanhas.linhas.reduce((a, c) => a + num(c.prospects), 0),
          reunioes: campanhas.linhas.reduce((a, c) => a + num(c.meetings), 0),
        },
      },
      erro: null,
    };
  }

  if (nome === "funnel") {
    const soma = (coluna: string) => campanhas.linhas.reduce((a, c) => a + num(c[coluna]), 0);
    const prospects = soma("prospects");
    const enviados = soma("sent");
    const abertos = soma("opened");
    const respondidos = soma("replied");
    const reunioes = soma("meetings");
    return {
      data: {
        gerado_em: geradoEm,
        etapas: { prospects, enviados, abertos, respondidos, reunioes },
        taxas: {
          envio: taxa(enviados, prospects),
          abertura: taxa(abertos, enviados),
          resposta: taxa(respondidos, enviados),
          reuniao: taxa(reunioes, respondidos),
        },
      },
      erro: null,
    };
  }

  if (nome === "sectors" || nome === "sources") {
    const chave = nome === "sectors" ? "sector" : "source";
    const vazio = nome === "sectors" ? "(sem setor)" : "(desconhecida)";
    const grupos = new Map<string, { quantidade: number; ipcSoma: number; ipcAmostras: number }>();
    for (const empresa of empresas.linhas) {
      const grupo = texto(empresa[chave], vazio);
      const atual = grupos.get(grupo) ?? { quantidade: 0, ipcSoma: 0, ipcAmostras: 0 };
      atual.quantidade += 1;
      const score = num(empresa.ipc_score);
      if (score > 0) {
        atual.ipcSoma += score;
        atual.ipcAmostras += 1;
      }
      grupos.set(grupo, atual);
    }
    const itens = [...grupos.entries()]
      .map(([grupo, dados]) => ({
        [chave]: grupo,
        empresas: dados.quantidade,
        ipc_medio: dados.ipcAmostras > 0 ? Math.round(dados.ipcSoma / dados.ipcAmostras) : 0,
      }))
      .sort((a, b) => Number(b.empresas) - Number(a.empresas));
    return { data: { gerado_em: geradoEm, total: empresas.linhas.length, itens }, erro: null };
  }

  if (nome === "campaigns") {
    const itens = campanhas.linhas
      .map((c) => {
        const prospects = num(c.prospects);
        const enviados = num(c.sent);
        const abertos = num(c.opened);
        const respondidos = num(c.replied);
        const reunioes = num(c.meetings);
        return {
          name: texto(c.name, "(sem nome)"),
          prospects,
          sent: enviados,
          opened: abertos,
          replied: respondidos,
          meetings: reunioes,
          taxa_abertura: taxa(abertos, enviados),
          taxa_resposta: taxa(respondidos, enviados),
          taxa_reuniao: taxa(reunioes, respondidos),
        };
      })
      .sort((a, b) => b.prospects - a.prospects);
    return { data: { gerado_em: geradoEm, total: itens.length, itens }, erro: null };
  }

  if (nome === "scrapes") {
    const grupos = new Map<string, { quantidade: number; resultados: number }>();
    for (const job of raspagens.linhas) {
      const status = texto(job.status, "(desconhecido)");
      const atual = grupos.get(status) ?? { quantidade: 0, resultados: 0 };
      atual.quantidade += 1;
      atual.resultados += num(job.results_count);
      grupos.set(status, atual);
    }
    const itens = [...grupos.entries()]
      .map(([status, dados]) => ({ status, jobs: dados.quantidade, resultados: dados.resultados }))
      .sort((a, b) => b.jobs - a.jobs);
    return { data: { gerado_em: geradoEm, total: raspagens.linhas.length, itens }, erro: null };
  }

  const grupos = new Map<string, {
    quantidade: number;
    leads: number;
    qualificados: number;
    taxaSoma: number;
    taxaAmostras: number;
  }>();
  for (const workflow of workflows.linhas) {
    const status = texto(workflow.status, "(desconhecido)");
    const atual = grupos.get(status) ?? {
      quantidade: 0,
      leads: 0,
      qualificados: 0,
      taxaSoma: 0,
      taxaAmostras: 0,
    };
    atual.quantidade += 1;
    atual.leads += num(workflow.leads_processed);
    atual.qualificados += num(workflow.leads_qualified);
    const taxaWorkflow = num(workflow.success_rate);
    if (taxaWorkflow > 0) {
      atual.taxaSoma += taxaWorkflow;
      atual.taxaAmostras += 1;
    }
    grupos.set(status, atual);
  }
  const itens = [...grupos.entries()]
    .map(([status, dados]) => ({
      status,
      workflows: dados.quantidade,
      leads_processados: dados.leads,
      leads_qualificados: dados.qualificados,
      taxa_qualificacao: taxa(dados.qualificados, dados.leads),
      success_rate_medio: dados.taxaAmostras > 0
        ? Math.round((dados.taxaSoma / dados.taxaAmostras) * 10) / 10
        : 0,
    }))
    .sort((a, b) => b.leads_processados - a.leads_processados);
  return { data: { gerado_em: geradoEm, total: workflows.linhas.length, itens }, erro: null };
}