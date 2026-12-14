import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * jsPDF v4 expõe os métodos na instância, não no protótipo — `vi.spyOn` não
 * alcança. O dublê abaixo registra as chamadas que o relatório faz.
 */
const registro = { imagens: [] as string[], paginas: 1, salvos: 0 };

vi.mock("jspdf", () => {
  class DocFalso {
    internal = { getNumberOfPages: () => registro.paginas, pageSize: { getWidth: () => 210, getHeight: () => 297 } };
    // jspdf-autotable grava a geometria da última tabela nesta propriedade.
    lastAutoTable = { finalY: 90 };
    setFillColor() {}
    setTextColor() {}
    setFontSize() {}
    setPage() {}
    rect() {}
    text() {}
    addPage() {
      registro.paginas += 1;
    }
    addImage(_png: string) {
      registro.imagens.push(_png);
    }
    save() {
      registro.salvos += 1;
    }
  }
  return { default: DocFalso };
});

vi.mock("jspdf-autotable", () => ({ default: () => undefined }));

/** Tabela vazia: o relatório sai com capa, resumo e a seção de gráficos. */
vi.mock("@/integrations/supabase/withOrg", () => {
  const cadeia: Record<string, unknown> = {};
  cadeia.select = () => cadeia;
  cadeia.eq = () => cadeia;
  cadeia.order = () => cadeia;
  cadeia.then = (ok: (v: unknown) => void) => ok({ data: [], error: null });
  return { db: { from: () => cadeia } };
});

import { exportAnalyticsPDF } from "./exportAnalyticsPDF";

const PNG_FALSO =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==";

describe("PDF de Analytics com snapshot dos gráficos (F4)", () => {
  beforeEach(() => {
    registro.imagens = [];
    registro.paginas = 1;
    registro.salvos = 0;
  });

  it("inclui uma imagem por gráfico capturado", async () => {
    await exportAnalyticsPDF({
      graficos: [
        { titulo: "Empresas por Fonte", png: PNG_FALSO },
        { titulo: "Distribuição de Score IPC", png: PNG_FALSO },
      ],
    });
    expect(registro.imagens).toHaveLength(2);
    expect(registro.salvos).toBe(1);
  });

  it("sem gráficos o relatório continua sendo gerado", async () => {
    await exportAnalyticsPDF();
    expect(registro.imagens).toHaveLength(0);
    expect(registro.salvos).toBe(1);
  });

  it("abre página nova quando os gráficos não cabem na primeira", async () => {
    const graficos = Array.from({ length: 9 }, (_, i) => ({
      titulo: `Gráfico ${i + 1}`,
      png: PNG_FALSO,
    }));
    await exportAnalyticsPDF({ graficos });
    expect(registro.imagens).toHaveLength(9);
    expect(registro.paginas).toBeGreaterThan(2);
  });
});
