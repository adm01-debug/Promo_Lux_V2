// ============================================================================
// _shared/audit-stream-format.ts
// Formatacao PURA do stream de audit log para SIEM (H10).
//
// Tres formatos suportados, que cobrem os coletores mais usados:
//   ndjson -> Splunk HEC, Datadog, Elastic (um JSON por linha)
//   json   -> webhook generico / n8n / Lambda intermediaria
//   cef    -> ArcSight / QRadar (Common Event Format, RFC de facto da Micro Focus)
//
// Regras do CEF (o formato que exige cuidado):
//   - cabecalho: `CEF:0|Fabricante|Produto|Versao|IdEvento|Nome|Severidade|Extensoes`
//   - em qualquer campo do cabecalho, `\` e `|` precisam de escape com `\`
//   - em valores de extensao, `\`, `=` e a quebra de linha precisam de escape
//   - sem essa sanitizacao, um `table_name` com `|` desalinha a linha inteira e
//     o SIEM rejeita o evento (ou pior, interpreta campo errado)
// ============================================================================

export type EventoAuditoria = {
  id: string;
  organization_id: string;
  actor_id: string | null;
  action: string;
  table_name: string;
  record_id: string;
  old_data?: unknown;
  new_data?: unknown;
  metadata?: unknown;
  created_at: string;
};

export type FormatoStream = "ndjson" | "json" | "cef";

export const FORMATOS_STREAM: readonly FormatoStream[] = ["ndjson", "json", "cef"];

export function ehFormatoStream(v: string): v is FormatoStream {
  return (FORMATOS_STREAM as readonly string[]).includes(v);
}

export function mimeDoFormato(formato: FormatoStream): string {
  switch (formato) {
    case "ndjson":
      return "application/x-ndjson";
    case "cef":
      return "text/plain; charset=utf-8";
    case "json":
    default:
      return "application/json";
  }
}

/** Escapa um campo do cabecalho CEF (`\` e `|`). */
function escaparCabecalho(v: string): string {
  return v.replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/[\r\n]+/g, " ");
}

/** Escapa um valor de extensao CEF (`\`, `=` e quebras de linha). */
function escaparValor(v: string): string {
  return v.replace(/\\/g, "\\\\").replace(/=/g, "\\=").replace(/[\r\n]+/g, " ");
}

/** Severidade CEF: 0-10. Exclusao de dado e mais grave que leitura. */
function severidade(action: string): number {
  const a = action.toLowerCase();
  if (a.includes("delete") || a.includes("excluir") || a.includes("remove")) return 7;
  if (a.includes("insert") || a.includes("create") || a.includes("update")) return 5;
  return 3;
}

function extensoesCef(ev: EventoAuditoria): string {
  const partes = [
    `rt=${Date.parse(ev.created_at) || 0}`,
    `suser=${escaparValor(ev.actor_id ?? "sistema")}`,
    `cs1Label=Table cs1=${escaparValor(ev.table_name)}`,
    `cs2Label=Record cs2=${escaparValor(ev.record_id)}`,
    `cs3Label=Org cs3=${escaparValor(ev.organization_id)}`,
    `cs4Label=AuditId cs4=${escaparValor(ev.id)}`,
    `cs5Label=Action cs5=${escaparValor(ev.action)}`,
  ];
  const detalhe = ev.new_data ?? ev.old_data ?? ev.metadata;
  if (detalhe !== undefined && detalhe !== null) {
    partes.push(`msg=${escaparValor(JSON.stringify(detalhe).slice(0, 900))}`);
  }
  return partes.join(" ");
}

function linhaCef(ev: EventoAuditoria): string {
  return [
    "CEF:0",
    "Promo",
    "Lux",
    "1.0",
    escaparCabecalho(ev.action),
    escaparCabecalho(ev.action),
    String(severidade(ev.action)),
    extensoesCef(ev),
  ].join("|");
}

/**
 * Serializa os eventos no formato pedido.
 * Lista vazia devolve string vazia -- quem chama decide se ainda envia (o
 * runner nao envia corpo vazio, apenas registra "sem novidade").
 */
export function formatarEventos(eventos: EventoAuditoria[], formato: FormatoStream): string {
  if (eventos.length === 0) return "";
  if (formato === "json") return JSON.stringify(eventos, null, 2);
  if (formato === "cef") return eventos.map(linhaCef).join("\n") + "\n";
  return eventos.map((e) => JSON.stringify(e)).join("\n") + "\n";
}

/** Assinatura HMAC-SHA256 em hexadecimal, no formato `sha256=<hex>`. */
export async function assinarCorpo(segredo: string, corpo: string): Promise<string> {
  const chave = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(segredo),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const assinatura = await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(corpo));
  const hex = Array.from(new Uint8Array(assinatura))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `sha256=${hex}`;
}