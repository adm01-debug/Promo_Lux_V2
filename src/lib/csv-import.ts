/**
 * Leitura de CSV para importação: aceita o que o Excel em português salva
 * (ponto e vírgula, Windows-1252), além de vírgula e tabulação.
 */

/** Campos de `companies` que a importação sabe preencher, com o rótulo da tela. */
export const COMPANY_IMPORT_FIELDS = {
  name: "Nome",
  cnpj: "CNPJ",
  sector: "Setor",
  location: "Localização",
  email: "E-mail",
  phone: "Telefone",
  website: "Website",
  linkedin_url: "LinkedIn",
  instagram_url: "Instagram",
  employees: "Funcionários",
  revenue: "Faturamento",
  description: "Descrição",
} as const;

export type CompanyImportField = keyof typeof COMPANY_IMPORT_FIELDS;

/** Cabeçalho já normalizado (ver `normalizeHeader`) → campo canônico. */
const COLUMN_ALIASES: Record<string, CompanyImportField> = {
  nome: "name",
  name: "name",
  empresa: "name",
  razao_social: "name",
  cnpj: "cnpj",
  setor: "sector",
  sector: "sector",
  segmento: "sector",
  localizacao: "location",
  location: "location",
  cidade: "location",
  local: "location",
  email: "email",
  e_mail: "email",
  telefone: "phone",
  phone: "phone",
  fone: "phone",
  website: "website",
  site: "website",
  url: "website",
  linkedin: "linkedin_url",
  linkedin_url: "linkedin_url",
  instagram: "instagram_url",
  instagram_url: "instagram_url",
  funcionarios: "employees",
  employees: "employees",
  faturamento: "revenue",
  revenue: "revenue",
  descricao: "description",
  description: "description",
};

/** "Razão social" → "razao_social" (sem BOM, acento, caixa ou hífen). */
export function normalizeHeader(header: string): string {
  return header
    .replace(/^\uFEFF/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

/**
 * Sugere um campo por coluna; cada campo é sugerido uma única vez. Com duas
 * colunas do mesmo campo ("nome" e "empresa", "telefone" e "fone"), vale a
 * última que tenha algum dado; sem dado em nenhuma, a última.
 */
export function suggestMapping(
  header: string[],
  dataRows: string[][] = [],
): (CompanyImportField | null)[] {
  const fields = header.map((h) => COLUMN_ALIASES[normalizeHeader(h)] ?? null);
  const hasData = (col: number) => dataRows.some((r) => r[col]?.trim());
  const chosen = new Map<CompanyImportField, number>();
  fields.forEach((field, col) => {
    if (!field) return;
    const current = chosen.get(field);
    if (current === undefined || hasData(col) || !hasData(current))
      chosen.set(field, col);
  });
  return fields.map((field, col) =>
    field && chosen.get(field) === col ? field : null,
  );
}

/**
 * UTF-16 ("Texto Unicode" do Excel), UTF-8 ou Windows-1252. Um byte ruim num
 * arquivo que já tem acentos válidos em UTF-8 não troca a codificação inteira.
 */
export function decodeCsv(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  if (bytes[0] === 0xff && bytes[1] === 0xfe)
    return new TextDecoder("utf-16le").decode(bytes);
  const utf8 = new TextDecoder("utf-8").decode(bytes);
  if (!utf8.includes("\uFFFD") || /[\u0080-\uFFFC]/.test(utf8)) return utf8;
  return new TextDecoder("windows-1252").decode(bytes);
}

export type CsvDelimiter = "," | ";" | "\t";

/** O separador é o que mais aparece, fora de aspas, na linha de cabeçalho. */
export function detectDelimiter(text: string): CsvDelimiter {
  const header = text.replace(/^[\uFEFF\r\n]+/, "");
  const counts: Record<CsvDelimiter, number> = { ",": 0, ";": 0, "\t": 0 };
  let inQuotes = false;
  for (const c of header) {
    if (c === '"') inQuotes = !inQuotes;
    else if (!inQuotes) {
      if (c === "\n" || c === "\r") break;
      if (c === "," || c === ";" || c === "\t") counts[c]++;
    }
  }
  let best: CsvDelimiter = ",";
  for (const d of [";", "\t"] as const) if (counts[d] > counts[best]) best = d;
  return best;
}

/** Linhas do arquivo, com suporte a aspas; descarta linhas em branco. */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "");
  const delimiter = detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === delimiter) {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((v) => v.trim() !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== "" || row.length) {
    row.push(field);
    if (row.some((v) => v.trim() !== "")) rows.push(row);
  }
  return rows;
}
