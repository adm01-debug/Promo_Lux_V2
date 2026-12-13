/**
 * Gerador mínimo de XLSX (Office Open XML) sem dependência externa.
 *
 * Um ZIP "stored" + o XML de planilha cabem em poucas linhas; `xlsx` e
 * `exceljs` pesam ~1 MB no bundle e trazem um pacote npm a mais só para
 * gerar arquivo com múltiplas abas. Validado abrindo o resultado com
 * openpyxl (ver xlsx.test.ts e o relatório da PR).
 */

const encoder = new TextEncoder();

export type XlsxCell = string | number | boolean | null | undefined;

export type XlsxSheet = {
  nome: string;
  /** Primeira linha é tratada como cabeçalho (negrito). */
  linhas: XlsxCell[][];
};

/** CRC-32 (polinômio 0xEDB88320), usado no diretório do ZIP. */
export function crc32(dados: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < dados.length; i++) {
    crc ^= dados[i];
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

type Entrada = { nome: string; dados: Uint8Array };

function zipStored(entradas: Entrada[]): Uint8Array {
  const agora = new Date();
  const hora =
    ((agora.getHours() << 11) | (agora.getMinutes() << 5) | Math.floor(agora.getSeconds() / 2)) & 0xffff;
  const data =
    (((agora.getFullYear() - 1980) << 9) | ((agora.getMonth() + 1) << 5) | agora.getDate()) & 0xffff;

  const locais: Uint8Array[] = [];
  const centrais: Uint8Array[] = [];
  let deslocamento = 0;

  for (const entrada of entradas) {
    const nome = encoder.encode(entrada.nome);
    const tamanho = entrada.dados.length;
    const crc = crc32(entrada.dados);

    const local = new Uint8Array(30 + nome.length + tamanho);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, hora, true);
    lv.setUint16(12, data, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, tamanho, true);
    lv.setUint32(22, tamanho, true);
    lv.setUint16(26, nome.length, true);
    lv.setUint16(28, 0, true);
    local.set(nome, 30);
    local.set(entrada.dados, 30 + nome.length);
    locais.push(local);

    const central = new Uint8Array(46 + nome.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, hora, true);
    cv.setUint16(14, data, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, tamanho, true);
    cv.setUint32(24, tamanho, true);
    cv.setUint16(28, nome.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, deslocamento, true);
    central.set(nome, 46);
    centrais.push(central);

    deslocamento += local.length;
  }

  const tamanhoCentral = centrais.reduce((total, c) => total + c.length, 0);
  const fim = new Uint8Array(22);
  const fv = new DataView(fim.buffer);
  fv.setUint32(0, 0x06054b50, true);
  fv.setUint16(4, 0, true);
  fv.setUint16(6, 0, true);
  fv.setUint16(8, entradas.length, true);
  fv.setUint16(10, entradas.length, true);
  fv.setUint32(12, tamanhoCentral, true);
  fv.setUint32(16, deslocamento, true);
  fv.setUint16(20, 0, true);

  const partes = [...locais, ...centrais, fim];
  const saida = new Uint8Array(partes.reduce((total, p) => total + p.length, 0));
  let posicao = 0;
  for (const parte of partes) {
    saida.set(parte, posicao);
    posicao += parte.length;
  }
  return saida;
}

function escaparXml(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Remove caracteres e o tamanho que o Excel recusa em nome de aba. */
export function nomeAbaValido(nome: string, indice: number): string {
  const limpo = nome.replace(/[\\/?*[\]:]/g, " ").replace(/^'+|'+$/g, "").trim().slice(0, 31).trim();
  return limpo || `Planilha ${indice + 1}`;
}

function nomeColuna(indice: number): string {
  let restante = indice + 1;
  let nome = "";
  while (restante > 0) {
    const resto = (restante - 1) % 26;
    nome = String.fromCharCode(65 + resto) + nome;
    restante = Math.floor((restante - 1) / 26);
  }
  return nome;
}

function celulaXml(valor: XlsxCell, referencia: string, negrito: boolean): string {
  const estilo = negrito ? ' s="1"' : "";
  if (valor === null || valor === undefined) return "";
  if (typeof valor === "number" && Number.isFinite(valor)) {
    return `<c r="${referencia}"${estilo}><v>${valor}</v></c>`;
  }
  if (typeof valor === "boolean") {
    return `<c r="${referencia}"${estilo} t="b"><v>${valor ? 1 : 0}</v></c>`;
  }
  const texto = String(valor);
  if (!texto) return "";
  return `<c r="${referencia}"${estilo} t="inlineStr"><is><t xml:space="preserve">${escaparXml(texto)}</t></is></c>`;
}

function planilhaXml(aba: XlsxSheet): string {
  const linhas = aba.linhas
    .map((linha, indiceLinha) => {
      const negrito = indiceLinha === 0;
      const celulas = linha
        .map((valor, indiceColuna) => celulaXml(valor, `${nomeColuna(indiceColuna)}${indiceLinha + 1}`, negrito))
        .join("");
      return celulas ? `<row r="${indiceLinha + 1}">${celulas}</row>` : "";
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${linhas}</sheetData></worksheet>`;
}

const ESTILOS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

/** Bytes do arquivo XLSX (uma aba por item de `abas`). */
export function gerarXlsxBytes(abas: XlsxSheet[]): Uint8Array {
  const nomes: string[] = [];
  const usados = new Set<string>();
  for (const [indice, aba] of abas.entries()) {
    let nome = nomeAbaValido(aba.nome, indice);
    let sufixo = 2;
    while (usados.has(nome.toLowerCase())) {
      const marca = ` (${sufixo++})`;
      nome = `${nome.slice(0, 31 - marca.length)}${marca}`;
    }
    usados.add(nome.toLowerCase());
    nomes.push(nome);
  }

  const entradas: Entrada[] = [];
  const total = abas.length;
  const overrides = abas
    .map(
      (_, i) =>
        `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
    )
    .join("");

  entradas.push({
    nome: "[Content_Types].xml",
    dados: encoder.encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${overrides}</Types>`,
    ),
  });
  entradas.push({
    nome: "_rels/.rels",
    dados: encoder.encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ),
  });
  entradas.push({
    nome: "xl/workbook.xml",
    dados: encoder.encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${nomes
        .map((nome, i) => `<sheet name="${escaparXml(nome)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
        .join("")}</sheets></workbook>`,
    ),
  });
  entradas.push({
    nome: "xl/_rels/workbook.xml.rels",
    dados: encoder.encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${abas
        .map(
          (_, i) =>
            `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`,
        )
        .join("")}<Relationship Id="rId${total + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    ),
  });
  entradas.push({ nome: "xl/styles.xml", dados: encoder.encode(ESTILOS) });
  abas.forEach((aba, i) => {
    entradas.push({ nome: `xl/worksheets/sheet${i + 1}.xml`, dados: encoder.encode(planilhaXml(aba)) });
  });

  return zipStored(entradas);
}

/** Monta o arquivo XLSX e devolve o Blob pronto para download. */
export function gerarXlsx(abas: XlsxSheet[]): Blob {
  const bytes = gerarXlsxBytes(abas);
  const buffer = new ArrayBuffer(bytes.length);
  new Uint8Array(buffer).set(bytes);
  return new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}