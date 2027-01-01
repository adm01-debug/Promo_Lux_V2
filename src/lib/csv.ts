/**
 * Utilitário de exportação CSV compatível com Excel/PT-BR (BOM UTF-8),
 * com escape correto de vírgulas, aspas e quebras de linha.
 */
import { sanitizeCell } from "./exportCSV";
import { avisarExportacaoDesligada, exportacaoLiberada, registrarDownload } from "./registroDeExportacao";

export type CsvValue = string | number | null | undefined;

function escapeCell(value: CsvValue): string {
  // sanitizeCell neutraliza injeção de fórmula (=, +, -, @, tab, CR) sem
  // corromper números negativos legítimos — mesma proteção de exportCSV.ts,
  // importada em vez de duplicada (a cópia anterior deste arquivo não tinha
  // a proteção e havia divergido).
  const s = sanitizeCell(value);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function buildCsv(headers: string[], rows: CsvValue[][]): string {
  const lines = [
    headers.map(escapeCell).join(","),
    ...rows.map((r) => r.map(escapeCell).join(",")),
  ];
  return "\uFEFF" + lines.join("\n");
}

/**
 * @param tela Nome da tela ou rotina que gera o arquivo, para o rastro da
 *   E177 (`audit_logs`). Sem ele o download continua funcionando, mas fica
 *   sem saber de onde saiu.
 */
export function downloadCsv(
  filename: string,
  headers: string[],
  rows: CsvValue[][],
  tela?: string,
): void {
  // E090: sem liberação explícita da tela, o arquivo não é gerado.
  if (!exportacaoLiberada(tela ?? filename)) {
    avisarExportacaoDesligada();
    return;
  }
  // Dispara antes do clique e sem `await`: o rastro não atrasa nem impede o
  // download, e `registrarDownload` já engole qualquer falha.
  void registrarDownload({ tela: tela ?? filename, linhas: rows.length });
  const blob = new Blob([buildCsv(headers, rows)], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
