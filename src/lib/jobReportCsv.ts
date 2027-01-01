import { format } from "date-fns";
import { sanitizeCell } from "./exportCSV";
import { registrarExportacao } from "./registrarExportacao";
import {
  avisarExportacaoDesligada,
  exportacaoLiberada,
} from "./registroDeExportacao";

export interface JobDoRelatorio {
  id: string;
  name?: string | null;
  status?: string | null;
  created_at?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
}

export interface EtapaDoRelatorio {
  name?: string | null;
  status?: string | null;
  started_at?: string | null;
  message?: string | null;
  error_stack?: string | null;
}

export interface EmpresaDoRelatorio {
  id?: string | null;
  name?: string | null;
  sector?: string | null;
  location?: string | null;
  website?: string | null;
  email?: string | null;
  phone?: string | null;
  ipc_score?: number | null;
}

export interface ResultadoDoRelatorio {
  companies?: EmpresaDoRelatorio | null;
}

/** Marca de "sem valor" usada nas três seções do relatório. */
const VAZIO = "-";

const celula = (valor: unknown): string => {
  // A-089: `sanitizeCell` neutraliza fórmula (=, +, -, @, tab, CR) sem corromper
  // número negativo legítimo. Nome de empresa raspado é texto de terceiro: sem
  // isso, "=cmd|..." abre como fórmula no Excel de quem recebe o relatório.
  // O hífen sozinho é a marca de "sem valor" deste relatório, não uma fórmula:
  // prefixá-lo com apóstrofo sujaria toda célula vazia do arquivo.
  const s = valor === VAZIO ? VAZIO : sanitizeCell(valor);
  return `"${s.replace(/"/g, '""')}"`;
};

const duracao = (job: JobDoRelatorio): string => {
  if (!job.started_at || !job.completed_at) return "-";
  const segundos = Math.max(
    0,
    Math.round(
      (new Date(job.completed_at).getTime() -
        new Date(job.started_at).getTime()) /
        1000,
    ),
  );
  return `${segundos}s`;
};

const dataHora = (
  valor: string | null | undefined,
  padrao = "dd/MM/yyyy HH:mm",
): string => {
  if (!valor) return "-";
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? "-" : format(d, padrao);
};

/**
 * Relatório completo de uma execução: resumo + linha do tempo das etapas +
 * resultados. Fonte única da aba de detalhes e do menu do cartão no
 * Monitoramento (A-087), com as células neutralizadas (A-089).
 */
export const montarRelatorioDoJob = (
  job: JobDoRelatorio,
  etapas: EtapaDoRelatorio[],
  resultados: ResultadoDoRelatorio[],
): string => {
  const secoes: unknown[][] = [];

  secoes.push(["RESUMO DA EXECUÇÃO"]);
  secoes.push(["ID", job.id]);
  secoes.push(["Nome", job.name ?? "-"]);
  secoes.push(["Status", job.status ?? "-"]);
  secoes.push(["Duração", duracao(job)]);
  secoes.push(["Data", dataHora(job.created_at)]);
  secoes.push([""]);

  secoes.push(["TIMELINE DE EXECUÇÃO"]);
  secoes.push(["Etapa", "Status", "Início", "Mensagem", "Erro"]);
  etapas.forEach((e) => {
    secoes.push([
      e.name ?? "-",
      e.status ?? "-",
      dataHora(e.started_at, "HH:mm:ss"),
      e.message ?? "",
      e.error_stack ? "Sim (ver log)" : "Não",
    ]);
  });
  secoes.push([""]);

  secoes.push(["RESULTADOS (LEADS)"]);
  secoes.push([
    "ID Empresa",
    "Nome",
    "Setor",
    "Localização",
    "Website",
    "Email",
    "Telefone",
    "IPC Score",
  ]);
  resultados.forEach((r) => {
    const c = r.companies ?? {};
    secoes.push([
      c.id ?? "-",
      c.name ?? "-",
      c.sector ?? "-",
      c.location ?? "-",
      c.website ?? "-",
      c.email ?? "-",
      c.phone ?? "-",
      c.ipc_score ?? 0,
    ]);
  });

  // BOM: o Excel em PT-BR abre CSV sem BOM com acento quebrado.
  return (
    "\uFEFF" + secoes.map((linha) => linha.map(celula).join(",")).join("\n")
  );
};

/** Dispara o download do relatório no navegador. */
export const baixarRelatorioDoJob = (
  job: JobDoRelatorio,
  etapas: EtapaDoRelatorio[],
  resultados: ResultadoDoRelatorio[],
): void => {
  if (!exportacaoLiberada("relatorio-do-job")) {
    avisarExportacaoDesligada();
    return;
  }
  const blob = new Blob([montarRelatorioDoJob(job, etapas, resultados)], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `lux_report_${job.id}.csv`;
  a.style.visibility = "hidden";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  registrarExportacao("relatorio-do-job", resultados.length);
};
