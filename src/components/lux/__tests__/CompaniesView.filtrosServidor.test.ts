import { describe, it, expect } from "vitest";
import { aplicaFiltrosServidor } from "../companies/companyListFilters";
import type { CompanyFiltersState } from "../CompanyFilters";
import type { ScoreRange } from "../company-filters-utils";

/**
 * Cadeia falsa do query builder: registra cada filtro aplicado. O que importa
 * aqui e que TODO filtro da tela saia como filtro do servidor — se um ficar no
 * navegador, a pagina 2 passa a filtrar apenas o que veio na pagina 2.
 */
function cadeiaFalsa() {
  const chamadas: { metodo: string; args: unknown[] }[] = [];
  const cadeia = {
    or: (f: string) => { chamadas.push({ metodo: "or", args: [f] }); return cadeia; },
    in: (c: string, v: string[]) => { chamadas.push({ metodo: "in", args: [c, v] }); return cadeia; },
    is: (c: string, v: null) => { chamadas.push({ metodo: "is", args: [c, v] }); return cadeia; },
    eq: (c: string, v: unknown) => { chamadas.push({ metodo: "eq", args: [c, v] }); return cadeia; },
  };
  return { cadeia, chamadas };
}

const filtrosVazios = (): CompanyFiltersState => ({
  search: "",
  selectedSectors: new Set<string>(),
  selectedLocations: new Set<string>(),
  selectedSources: new Set<string>(),
  selectedStatus: new Set<string>(),
  selectedScores: new Set<ScoreRange>(),
});

describe("aplicaFiltrosServidor", () => {
  it("sem filtro nenhum, nao adiciona nada a consulta", () => {
    const { cadeia, chamadas } = cadeiaFalsa();
    aplicaFiltrosServidor(cadeia, filtrosVazios(), "");
    expect(chamadas).toEqual([]);
  });

  it("busca cobre nome, setor, localizacao e e-mail", () => {
    const { cadeia, chamadas } = cadeiaFalsa();
    aplicaFiltrosServidor(cadeia, filtrosVazios(), "acme");
    expect(chamadas).toHaveLength(1);
    const filtro = String(chamadas[0].args[0]);
    expect(filtro).toContain('name.ilike."%acme%"');
    expect(filtro).toContain('sector.ilike."%acme%"');
    expect(filtro).toContain('location.ilike."%acme%"');
    expect(filtro).toContain('email.ilike."%acme%"');
  });

  it("escapa virgula e aspas no termo buscado", () => {
    const { cadeia, chamadas } = cadeiaFalsa();
    aplicaFiltrosServidor(cadeia, filtrosVazios(), 'a,b"c');
    const filtro = String(chamadas[0].args[0]);
    // O valor inteiro vai entre aspas, com a aspa interna escapada: a virgula
    // deixa de ser separador de alternativa.
    expect(filtro).toContain('name.ilike."%a,b\\"c%"');
  });

  it("setores escolhidos viram IN no servidor", () => {
    const filtros = filtrosVazios();
    filtros.selectedSectors = new Set(["Tecnologia", "Varejo"]);
    const { cadeia, chamadas } = cadeiaFalsa();
    aplicaFiltrosServidor(cadeia, filtros, "");
    expect(chamadas).toEqual([
      { metodo: "in", args: ["sector", ["Tecnologia", "Varejo"]] },
    ]);
  });

  it("setor sem valor (rotulo —) vira IS NULL", () => {
    const filtros = filtrosVazios();
    filtros.selectedSectors = new Set(["—"]);
    const { cadeia, chamadas } = cadeiaFalsa();
    aplicaFiltrosServidor(cadeia, filtros, "");
    expect(chamadas).toEqual([{ metodo: "is", args: ["sector", null] }]);
  });

  it("setor real somado ao rotulo — vira OR com IS NULL", () => {
    const filtros = filtrosVazios();
    filtros.selectedSectors = new Set(["Tecnologia", "—"]);
    const { cadeia, chamadas } = cadeiaFalsa();
    aplicaFiltrosServidor(cadeia, filtros, "");
    expect(chamadas).toHaveLength(1);
    expect(String(chamadas[0].args[0])).toBe(
      'sector.in.("Tecnologia"),sector.is.null',
    );
  });

  it("cidade cobre o valor exato e o prefixo antes da virgula", () => {
    const filtros = filtrosVazios();
    filtros.selectedLocations = new Set(["São Paulo"]);
    const { cadeia, chamadas } = cadeiaFalsa();
    aplicaFiltrosServidor(cadeia, filtros, "");
    const filtro = String(chamadas[0].args[0]);
    expect(filtro).toContain('location.eq."São Paulo"');
    expect(filtro).toContain('location.ilike."São Paulo,%"');
  });

  it("situacao enriquecida vira igualdade; pendente aceita falso ou nulo", () => {
    const enriquecida = filtrosVazios();
    enriquecida.selectedStatus = new Set(["enriched"]);
    const a = cadeiaFalsa();
    aplicaFiltrosServidor(a.cadeia, enriquecida, "");
    expect(a.chamadas).toEqual([{ metodo: "eq", args: ["enriched", true] }]);

    const pendente = filtrosVazios();
    pendente.selectedStatus = new Set(["pending"]);
    const b = cadeiaFalsa();
    aplicaFiltrosServidor(b.cadeia, pendente, "");
    expect(b.chamadas).toEqual([
      { metodo: "or", args: ["enriched.is.false,enriched.is.null"] },
    ]);
  });

  it("as duas situacoes marcadas equivalem a nao filtrar", () => {
    const filtros = filtrosVazios();
    filtros.selectedStatus = new Set(["enriched", "pending"]);
    const { cadeia, chamadas } = cadeiaFalsa();
    aplicaFiltrosServidor(cadeia, filtros, "");
    expect(chamadas).toEqual([]);
  });

  it("empresa sem CNPJ vira filtro de nulo ou string vazia (E101)", () => {
    const filtros = filtrosVazios();
    filtros.onlyWithoutCnpj = true;
    const { cadeia, chamadas } = cadeiaFalsa();
    aplicaFiltrosServidor(cadeia, filtros, "");
    expect(chamadas).toEqual([
      { metodo: "or", args: ["cnpj.is.null,cnpj.eq."] },
    ]);
  });

  it("sem o filtro de CNPJ ligado, a consulta nao menciona cnpj", () => {
    const { cadeia, chamadas } = cadeiaFalsa();
    aplicaFiltrosServidor(cadeia, filtrosVazios(), "");
    expect(JSON.stringify(chamadas)).not.toContain("cnpj");
  });

  it("faixas de nota viram intervalos; a faixa mais baixa inclui nota nula", () => {
    const filtros = filtrosVazios();
    filtros.selectedScores = new Set<ScoreRange>(["90+", "60-74", "<60"]);
    const { cadeia, chamadas } = cadeiaFalsa();
    aplicaFiltrosServidor(cadeia, filtros, "");
    const filtro = String(chamadas[0].args[0]);
    expect(filtro).toContain("ipc_score.gte.90");
    expect(filtro).toContain("and(ipc_score.gte.60,ipc_score.lt.75)");
    expect(filtro).toContain("or(ipc_score.lt.60,ipc_score.is.null)");
  });

  it("combina busca, setor, situacao e nota na mesma consulta", () => {
    const filtros = filtrosVazios();
    filtros.selectedSectors = new Set(["Tecnologia"]);
    filtros.selectedStatus = new Set(["enriched"]);
    filtros.selectedScores = new Set<ScoreRange>(["90+"]);
    const { cadeia, chamadas } = cadeiaFalsa();
    aplicaFiltrosServidor(cadeia, filtros, "acme");
    expect(chamadas.map((c) => c.metodo)).toEqual(["or", "in", "eq", "or"]);
  });
});
