import { describe, expect, it } from "vitest";
import {
  dataIcal,
  dobrarLinhaIcal,
  escaparTextoIcal,
  montarIcs,
  nomeArquivoIcs,
} from "../ical";

const inicio = new Date("2026-12-13T11:30:00.000Z");

describe("ical", () => {
  it("escapa os caracteres reservados e quebra de linha", () => {
    expect(escaparTextoIcal("Reuniao; com, virgula\\ e\nlinha")).toBe(
      "Reuniao\\; com\\, virgula\\\\ e\\nlinha",
    );
  });

  it("formata data em UTC sem milissegundos", () => {
    expect(dataIcal(inicio)).toBe("20261213T113000Z");
  });

  it("monta calendario com inicio, fim padrao de 30 minutos e CRLF", () => {
    const ics = montarIcs({
      uid: "task-1",
      inicio,
      titulo: "Ligar para o cliente",
      agora: new Date("2026-12-12T00:00:00.000Z"),
    });

    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("UID:task-1\r\n");
    expect(ics).toContain("DTSTAMP:20261212T000000Z\r\n");
    expect(ics).toContain("DTSTART:20261213T113000Z\r\n");
    expect(ics).toContain("DTEND:20261213T120000Z\r\n");
    expect(ics).toContain("SUMMARY:Ligar para o cliente\r\n");
    expect(ics).not.toContain("BEGIN:VALARM");
  });

  it("respeita duracao propria e cria alarme quando pedido", () => {
    const ics = montarIcs({
      uid: "task-2",
      inicio,
      duracaoMinutos: 60,
      titulo: "Proposta",
      alarmeMinutosAntes: 15,
      descricao: "Enviar proposta revisada",
      url: "https://lux.example.com/deals/1",
    });

    expect(ics).toContain("DTEND:20261213T123000Z\r\n");
    expect(ics).toContain("BEGIN:VALARM");
    expect(ics).toContain("TRIGGER:-PT15M\r\n");
    expect(ics).toContain("DESCRIPTION:Enviar proposta revisada\r\n");
    expect(ics).toContain("URL:https://lux.example.com/deals/1\r\n");
  });

  it("dobra linhas longas em 75 octetos sem cortar acento", () => {
    const titulo = "Reuniao de alinhamento com o cliente sobre a proposta comercial e prazos de entrega";
    const ics = montarIcs({ uid: "task-3", inicio, titulo });
    const linhas = ics.split("\r\n").filter(Boolean);

    for (const linha of linhas) {
      expect(new TextEncoder().encode(linha).length).toBeLessThanOrEqual(75);
    }
    // A continuacao preserva o texto: desdobrar volta ao original.
    const desdobrado = ics.replace(/\r\n /g, "");
    expect(desdobrado).toContain(`SUMMARY:${titulo}`);
  });

  it("dobrarLinhaIcal nao parte caractere multibyte", () => {
    const partes = dobrarLinhaIcal("X:" + "á".repeat(80));
    expect(partes.length).toBeGreaterThan(1);
    expect(partes.join("").replace(/ /g, " ")).toContain("á".repeat(80));
    for (const parte of partes) {
      expect(new TextDecoder("utf-8", { fatal: true }).decode(new TextEncoder().encode(parte))).toBe(parte);
    }
  });

  it("nome do arquivo e seguro e identificavel", () => {
    expect(nomeArquivoIcs("Reunião c/ Cliente — Proposta", "1234abcd-9999")).toBe(
      "reuniao-c-cliente-proposta-1234abcd.ics",
    );
    expect(nomeArquivoIcs("", "abcdef12-0000")).toBe("tarefa-abcdef12.ics");
  });
});