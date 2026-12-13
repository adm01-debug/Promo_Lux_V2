/**
 * Interoperabilidade de calendario (RFC 5545): gera um arquivo .ics com um
 * compromisso, que Google Calendar, Outlook, Apple Calendar e Thunderbird
 * importam com um clique.
 *
 * E o caminho para o item G8 de `docs/auditoria-planejado/02-gaps-enterprise.md`
 * que nao depende de OAuth por conta: nenhum provedor precisa de credencial
 * para o usuario abrir a tarefa no calendario dele.
 */

export interface EventoIcal {
  /** UID estavel: o mesmo id sempre sobrescreve o evento em vez de duplicar. */
  uid: string;
  /** Momento do compromisso (o vencimento da tarefa). */
  inicio: Date;
  /** Duracao do bloco na agenda; padrao 30 minutos. */
  duracaoMinutos?: number;
  titulo: string;
  descricao?: string | null;
  /** Link de volta para o LUX. */
  url?: string | null;
  /** Alarme relativo ao inicio, em minutos antes. */
  alarmeMinutosAntes?: number | null;
  agora?: Date;
}

const CRLF = "\r\n";
const DURACAO_PADRAO_MINUTOS = 30;

/** Escapa texto de propriedade conforme RFC 5545 3.3.11. */
export function escaparTextoIcal(valor: string): string {
  return valor
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

/** Data UTC no formato de valor DATE-TIME: 20261213T113000Z. */
export function dataIcal(data: Date): string {
  const iso = data.toISOString(); // 2026-12-13T11:30:00.000Z
  return (
    iso.slice(0, 4) +
    iso.slice(5, 7) +
    iso.slice(8, 10) +
    "T" +
    iso.slice(11, 13) +
    iso.slice(14, 16) +
    iso.slice(17, 19) +
    "Z"
  );
}

/**
 * Dobra linhas em 75 octetos (RFC 5545 3.1) sem cortar caractere UTF-8 ao
 * meio: a continuacao comeca com um espaco.
 */
export function dobrarLinhaIcal(linha: string): string[] {
  const encoder = new TextEncoder();
  if (encoder.encode(linha).length <= 75) return [linha];

  const partes: string[] = [];
  let atual = "";
  let usado = 0;
  let limite = 75;
  for (const caractere of linha) {
    // Um caractere UTF-8 tem 1 a 4 octetos e nunca pode ser partido.
    const tamanho = encoder.encode(caractere).length;
    if (usado + tamanho > limite) {
      partes.push(atual);
      atual = "";
      usado = 0;
      limite = 74; // a continuacao perde 1 octeto para o espaco inicial
    }
    atual += caractere;
    usado += tamanho;
  }
  if (atual) partes.push(atual);
  return partes;
}
function propriedade(nome: string, valor: string): string[] {
  const [primeira, ...continuacoes] = dobrarLinhaIcal(`${nome}:${valor}`);
  // RFC 5545 3.1: a linha continuada comeca com um espaco.
  return [primeira, ...continuacoes.map((parte) => ` ${parte}`)];
}

/** Monta o arquivo .ics completo com um VEVENT. */
export function montarIcs(evento: EventoIcal): string {
  const duracao = evento.duracaoMinutos ?? DURACAO_PADRAO_MINUTOS;
  const fim = new Date(evento.inicio.getTime() + duracao * 60 * 1000);
  const linhas: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Promo Lux//Tarefas//PT-BR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    ...propriedade("UID", evento.uid),
    ...propriedade("DTSTAMP", dataIcal(evento.agora ?? new Date())),
    ...propriedade("DTSTART", dataIcal(evento.inicio)),
    ...propriedade("DTEND", dataIcal(fim)),
    ...propriedade("SUMMARY", escaparTextoIcal(evento.titulo)),
    ...propriedade("STATUS", "CONFIRMED"),
    ...propriedade("TRANSP", "OPAQUE"),
  ];

  if (evento.descricao) {
    linhas.push(...propriedade("DESCRIPTION", escaparTextoIcal(evento.descricao)));
  }
  if (evento.url) {
    linhas.push(...propriedade("URL", evento.url));
  }

  if (typeof evento.alarmeMinutosAntes === "number" && evento.alarmeMinutosAntes > 0) {
    linhas.push(
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      ...propriedade("TRIGGER", `-PT${Math.round(evento.alarmeMinutosAntes)}M`),
      ...propriedade("DESCRIPTION", escaparTextoIcal(evento.titulo)),
      "END:VALARM",
    );
  }

  linhas.push("END:VEVENT", "END:VCALENDAR");
  return linhas.join(CRLF) + CRLF;
}

/** Nome de arquivo seguro para o download. */
export function nomeArquivoIcs(titulo: string, id: string): string {
  const slug = titulo
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${slug || "tarefa"}-${id.slice(0, 8)}.ics`;
}

/** Dispara o download do arquivo .ics no navegador. */
export function baixarIcs(evento: EventoIcal): void {
  const conteudo = montarIcs(evento);
  const blob = new Blob([conteudo], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nomeArquivoIcs(evento.titulo, evento.uid);
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}