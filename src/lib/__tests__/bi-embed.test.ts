import { describe, expect, it } from "vitest";
import {
  barrasDoRelatorio,
  kpisDoResumo,
  lerParametrosBI,
  mensagemDeErroBI,
  snippetIframe,
  RELATORIO_PADRAO,
} from "@/lib/bi-embed";

const TOKEN = "lux_" + "a".repeat(64);

describe("lerParametrosBI", () => {
  it("le o token e cai no relatorio padrao sem `r`", () => {
    const { token, relatorio } = lerParametrosBI(`?t=${TOKEN}`);
    expect(token).toBe(TOKEN);
    expect(relatorio).toBe(RELATORIO_PADRAO);
  });

  it("aceita relatorio conhecido", () => {
    expect(lerParametrosBI(`?t=${TOKEN}&r=funnel`).relatorio).toBe("funnel");
  });

  it("ignora relatorio desconhecido em vez de quebrar", () => {
    expect(lerParametrosBI(`?t=${TOKEN}&r=nada`).relatorio).toBe(
      RELATORIO_PADRAO,
    );
  });

  it("trata token curto como ausente", () => {
    expect(lerParametrosBI("?t=curto").token).toBeNull();
  });

  it("funciona sem o `?` inicial", () => {
    expect(lerParametrosBI(`t=${TOKEN}`).token).toBe(TOKEN);
  });

  it("remove espacos do token vindo de copia/cola", () => {
    expect(lerParametrosBI(`?t=%20${TOKEN}%20`).token).toBe(TOKEN);
  });
});

describe("snippetIframe", () => {
  it("monta o iframe com token e relatorio", () => {
    const snippet = snippetIframe("https://app.exemplo/", TOKEN, "funnel");
    expect(snippet).toContain(
      'src="https://app.exemplo/embed/bi?t=' + TOKEN + '&r=funnel"',
    );
    expect(snippet).toContain('loading="lazy"');
  });

  it("omite `r` no relatorio padrao", () => {
    const snippet = snippetIframe("https://app.exemplo", TOKEN);
    expect(snippet).toContain(`embed/bi?t=${TOKEN}"`);
    expect(snippet).not.toContain("&r=");
  });
});

describe("mensagemDeErroBI", () => {
  it("explica token invalido sem jargao", () => {
    expect(mensagemDeErroBI(401, { error: "token_invalido" })).toContain(
      "Link invalido",
    );
  });

  it("usa o status quando o corpo nao veio", () => {
    expect(mensagemDeErroBI(403, null)).toContain("nao esta liberado");
  });

  it("tem mensagem neutra para erro desconhecido", () => {
    expect(mensagemDeErroBI(500, null)).toContain("Nao foi possivel carregar");
  });
});

describe("kpisDoResumo", () => {
  it("extrai os quatro KPIs do relatorio summary", () => {
    const kpis = kpisDoResumo({
      empresas: { total: 80, enriquecidas: 12, ipc_medio: 71, sem_setor: 9 },
      workflows: {
        leads_processados: 100,
        leads_qualificados: 25,
        taxa_qualificacao: 25,
      },
      campanhas: { total: 3, prospects: 300, reunioes: 7 },
    });
    expect(kpis.map((k) => k.rotulo)).toEqual([
      "Empresas",
      "IPC medio",
      "Leads qualificados",
      "Reunioes",
    ]);
    expect(kpis[0]).toMatchObject({ valor: "80", detalhe: "12 enriquecidas" });
    expect(kpis[2].detalhe).toBe("25% de 100");
  });

  it("devolve vazio sem dados", () => {
    expect(kpisDoResumo(null)).toEqual([]);
  });
});

describe("barrasDoRelatorio", () => {
  it("monta as cinco etapas do funil com taxa", () => {
    const barras = barrasDoRelatorio("funnel", {
      etapas: {
        prospects: 100,
        enviados: 80,
        abertos: 40,
        respondidos: 10,
        reunioes: 2,
      },
      taxas: { envio: 80, abertura: 50, resposta: 12.5, reuniao: 20 },
    });
    expect(barras).toHaveLength(5);
    expect(barras[1]).toMatchObject({
      rotulo: "Enviados",
      valor: 80,
      detalhe: "80%",
    });
    expect(barras[3].detalhe).toBe("12.5%");
  });

  it("usa a coluna certa por relatorio", () => {
    const itens = [
      { sector: "Industria", empresas: 30 },
      { sector: "Varejo", empresas: 5 },
    ];
    expect(barrasDoRelatorio("sectors", { itens })).toEqual([
      { rotulo: "Industria", valor: 30 },
      { rotulo: "Varejo", valor: 5 },
    ]);
  });

  it("limita a doze barras", () => {
    const itens = Array.from({ length: 30 }, (_, i) => ({
      status: `s${i}`,
      jobs: i,
    }));
    expect(barrasDoRelatorio("scrapes", { itens })).toHaveLength(12);
  });

  it("nao inventa barras para summary", () => {
    expect(barrasDoRelatorio("summary", { empresas: { total: 1 } })).toEqual(
      [],
    );
  });
});
