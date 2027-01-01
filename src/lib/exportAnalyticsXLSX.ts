import { db } from "@/integrations/supabase/withOrg";
import { gerarXlsx, type XlsxCell, type XlsxSheet } from "@/lib/xlsx";
import {
  avisarExportacaoDesligada,
  exportacaoLiberada,
  registrarDownload,
} from "@/lib/registroDeExportacao";

type Empresa = { sector: string | null; ipc_score: number | null; enriched: boolean | null };
type Raspagem = { status: string | null; results_count: number | null };
type Workflow = { status: string | null; leads_processed: number | null; leads_qualified: number | null; success_rate: number | null };
type Campanha = { name: string; prospects: number | null; sent: number | null; opened: number | null; replied: number | null; meetings: number | null };

/** Soma um campo numérico ignorando nulos. */
export function soma(linhas: Array<Record<string, unknown>>, campo: string): number {
  return linhas.reduce((total, linha) => total + Number(linha[campo] ?? 0), 0);
}

/** Agrupa por uma coluna e soma outra, do maior para o menor. */
export function agruparPorSoma<T extends Record<string, unknown>>(
  linhas: T[],
  chave: keyof T,
  campo: keyof T,
): Array<{ chave: string; total: number; quantidade: number }> {
  const mapa = new Map<string, { total: number; quantidade: number }>();
  for (const linha of linhas) {
    const nome = String(linha[chave] ?? "Não informado");
    const atual = mapa.get(nome) ?? { total: 0, quantidade: 0 };
    atual.total += Number(linha[campo] ?? 0);
    atual.quantidade += 1;
    mapa.set(nome, atual);
  }
  return [...mapa.entries()]
    .map(([chave, valor]) => ({ chave, ...valor }))
    .sort((a, b) => b.total - a.total || a.chave.localeCompare(b.chave, "pt-BR"));
}

/** Empresas por setor com score médio (ignora score zero, como o PDF). */
export function porSetor(empresas: Empresa[]): XlsxCell[][] {
  const mapa = new Map<string, { total: number; somaScore: number; comScore: number }>();
  for (const empresa of empresas) {
    const setor = empresa.sector?.trim() || "Não informado";
    const atual = mapa.get(setor) ?? { total: 0, somaScore: 0, comScore: 0 };
    atual.total += 1;
    if (empresa.ipc_score && empresa.ipc_score > 0) {
      atual.somaScore += empresa.ipc_score;
      atual.comScore += 1;
    }
    mapa.set(setor, atual);
  }
  return [
    ["Setor", "Empresas", "Score médio"],
    ...[...mapa.entries()]
      .sort((a, b) => b[1].total - a[1].total || a[0].localeCompare(b[0], "pt-BR"))
      .map(([setor, valor]) => [
        setor,
        valor.total,
        valor.comScore ? Math.round(valor.somaScore / valor.comScore) : "—",
      ]),
  ];
}

function baixar(blob: Blob, nome: string) {
  if (!exportacaoLiberada("analytics-xlsx")) {
    avisarExportacaoDesligada();
    return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/** Nome do arquivo com a data local, no mesmo formato do CSV exportado. */
export function nomeArquivoAnalytics(data = new Date()): string {
  const iso = data.toISOString().slice(0, 10);
  return `lux-analytics-${iso}.xlsx`;
}

export async function exportAnalyticsXLSX() {
  const [
    { data: empresas },
    { data: raspagens },
    { data: workflows },
    { data: campanhas },
  ] = await Promise.all([
    db.from("companies").select("sector, ipc_score, enriched, source, created_at"),
    db.from("scrape_jobs").select("status, results_count"),
    db.from("workflows").select("status, leads_processed, leads_qualified, success_rate"),
    db.from("campaigns").select("name, prospects, sent, opened, replied, meetings"),
  ]);

  const listaEmpresas = (empresas ?? []) as Empresa[];
  const listaRaspagens = (raspagens ?? []) as Raspagem[];
  const listaWorkflows = (workflows ?? []) as Workflow[];
  const listaCampanhas = (campanhas ?? []) as Campanha[];

  const totalEmpresas = listaEmpresas.length;
  const enriquecidas = listaEmpresas.filter((e) => e.enriched).length;
  const scores = listaEmpresas.map((e) => e.ipc_score ?? 0).filter((s) => s > 0);
  const scoreMedio = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  const jobsConcluidos = listaRaspagens.filter((r) => r.status === "completed").length;
  const leadsProcessados = listaWorkflows.reduce((a, w) => a + (w.leads_processed ?? 0), 0);

  const prospects = soma(listaCampanhas as unknown as Array<Record<string, unknown>>, "prospects");
  const enviados = soma(listaCampanhas as unknown as Array<Record<string, unknown>>, "sent");
  const abertos = soma(listaCampanhas as unknown as Array<Record<string, unknown>>, "opened");
  const respondidos = soma(listaCampanhas as unknown as Array<Record<string, unknown>>, "replied");
  const reunioes = soma(listaCampanhas as unknown as Array<Record<string, unknown>>, "meetings");

  const taxa = (valor: number, base: number) => (base > 0 ? `${Math.round((valor / base) * 100)}%` : "0%");

  const abas: XlsxSheet[] = [
    {
      nome: "Resumo",
      linhas: [
        ["Métrica", "Valor"],
        ["Empresas na base", totalEmpresas],
        ["Empresas enriquecidas", enriquecidas],
        ["Cobertura de enriquecimento", taxa(enriquecidas, totalEmpresas)],
        ["Score IPC médio", scoreMedio],
        ["Raspagens concluídas", `${jobsConcluidos}/${listaRaspagens.length}`],
        ["Leads processados", leadsProcessados],
        ["Prospects em campanhas", prospects],
        ["Reuniões geradas", reunioes],
        ["Gerado em", new Date().toLocaleString("pt-BR")],
      ],
    },
    {
      nome: "Funil",
      linhas: [
        ["Etapa", "Volume", "Taxa"],
        ["Prospects", prospects, "100%"],
        ["Enviados", enviados, taxa(enviados, prospects)],
        ["Abertos", abertos, taxa(abertos, enviados)],
        ["Respondidos", respondidos, taxa(respondidos, enviados)],
        ["Reuniões", reunioes, taxa(reunioes, respondidos)],
      ],
    },
    {
      nome: "Campanhas",
      linhas: [
        ["Campanha", "Prospects", "Enviados", "Abertos", "Respondidos", "Reuniões"],
        ...listaCampanhas.map((c) => [
          c.name,
          c.prospects ?? 0,
          c.sent ?? 0,
          c.opened ?? 0,
          c.replied ?? 0,
          c.meetings ?? 0,
        ]),
      ],
    },
    { nome: "Empresas por setor", linhas: porSetor(listaEmpresas) },
    {
      nome: "Raspagens",
      linhas: [
        ["Status", "Jobs", "Resultados"],
        ...agruparPorSoma(
          listaRaspagens as unknown as Array<Record<string, unknown>>,
          "status",
          "results_count",
        ).map((g) => [g.chave, g.quantidade, g.total]),
      ],
    },
    {
      nome: "Workflows",
      linhas: [
        ["Status", "Leads processados", "Leads qualificados", "Taxa média de sucesso"],
        ...agruparPorSoma(
          listaWorkflows as unknown as Array<Record<string, unknown>>,
          "status",
          "leads_processed",
        ).map((g) => {
          const doStatus = listaWorkflows.filter((w) => (w.status ?? "Não informado") === g.chave);
          const taxaMedia = doStatus.length
            ? Math.round(doStatus.reduce((a, w) => a + (w.success_rate ?? 0), 0) / doStatus.length)
            : 0;
          const qualificados = doStatus.reduce((a, w) => a + (w.leads_qualified ?? 0), 0);
          return [g.chave, g.total, qualificados, `${taxaMedia}%`];
        }),
      ],
    },
  ];

  baixar(gerarXlsx(abas), nomeArquivoAnalytics());
  // E177: o .xlsx leva as mesmas telas de dado do CSV, então também deixa rastro.
  void registrarDownload({
    tela: "Analytics / Excel (multi-aba)",
    linhas: abas.reduce((total, aba) => total + Math.max(0, aba.linhas.length - 1), 0),
  });
}