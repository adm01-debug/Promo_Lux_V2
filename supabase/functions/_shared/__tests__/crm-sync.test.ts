import { describe, expect, it } from "vitest";
import {
  acharConta,
  corpoDaConta,
  gravarConta,
  type Tokens,
} from "../../salesforce-sync/salesforce.ts";
import {
  acharOrganizacao,
  gravarOrganizacao,
} from "../../pipedrive-sync/pipedrive.ts";
import type { EmpresaParaCrm } from "../crm-empresa.ts";

// fetch de mentira: devolve as respostas na ordem em que o código chamar e
// guarda a URL/método para conferir o que foi enviado de verdade.
const original = globalThis.fetch;
let chamadas: Array<{ url: string; init?: RequestInit }> = [];
let respostas: unknown[] = [];

function mockar(respostasIniciais: unknown[]) {
  chamadas = [];
  respostas = [...respostasIniciais];
  globalThis.fetch = ((url: string, init?: RequestInit) => {
    chamadas.push({ url: String(url), init });
    const corpo = respostas.shift() ?? {};
    return Promise.resolve(
      new Response(JSON.stringify(corpo), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
  }) as typeof fetch;
}

const restaurar = () => {
  globalThis.fetch = original;
};

const tokens: Tokens = {
  access_token: "tok-sf",
  instance_url: "https://org.my.salesforce.com",
};

const empresa: EmpresaParaCrm = {
  id: "11111111-2222-3333-4444-555555555555",
  name: "Acme Brindes",
  website: "https://www.acme.com.br/contato",
  phone: "(11) 99999-0000",
  email: "contato@acme.com.br",
  location: "São Paulo",
  sector: "Brindes",
  description: "Desc",
  employees: 50,
  revenue: 1000000,
  cnpj: "12345678000199",
  linkedin_url: "https://linkedin.com/company/acme",
  raw_data: null,
};

it(
  "salesforce: corpoDaConta manda o site como veio e os números arredondados",
  () => {
    const corpo = corpoDaConta(empresa);
    expect("Acme Brindes").toEqual(corpo.Name);
    // Salesforce aceita URL completa no campo Website; só o que vai para a busca
    // (acharConta) usa o domínio limpo.
    expect("https://www.acme.com.br/contato").toEqual(corpo.Website);
    expect(50).toEqual(corpo.NumberOfEmployees);
    expect(1000000).toEqual(corpo.AnnualRevenue);
  },
);

it("salesforce: campo opcional vazio não vira null no corpo", () => {
  const corpo = corpoDaConta({ ...empresa, employees: null, revenue: null });
  expect(false).toEqual("NumberOfEmployees" in corpo);
  expect(false).toEqual("AnnualRevenue" in corpo);
});

it("salesforce: acha por site OU nome e manda o Bearer", async () => {
  mockar([{ records: [{ Id: "001X" }] }]);
  try {
    const id = await acharConta(tokens, empresa.name, "acme.com.br");
    expect("001X").toEqual(id);
    const url = decodeURIComponent(chamadas[0].url);
    expect(true).toEqual(url.includes("Website LIKE '%acme.com.br%'"));
    expect(true).toEqual(url.includes("Name = 'Acme Brindes'"));
    const cab = new Headers(chamadas[0].init?.headers as HeadersInit);
    expect("Bearer tok-sf").toEqual(cab.get("Authorization"));
  } finally {
    restaurar();
  }
});

it(
  "salesforce: apóstrofo no nome não quebra o SOQL (injeção)",
  async () => {
    mockar([{ records: [] }]);
    try {
      await acharConta(tokens, "D'Avila Brindes", null);
      const url = decodeURIComponent(chamadas[0].url);
      expect(true).toEqual(url.includes("Name = 'D\\'Avila Brindes'"));
    } finally {
      restaurar();
    }
  },
);

it("salesforce: conta existente recebe PATCH", async () => {
  mockar([{ records: [{ Id: "001X" }] }, {}]);
  try {
    const r = await gravarConta(tokens, empresa);
    expect({ id_externo: "001X", acao: "atualizada" }).toEqual(r);
    expect("PATCH").toEqual(chamadas[1].init?.method);
    expect(true).toEqual(chamadas[1].url.endsWith("/sobjects/Account/001X"));
  } finally {
    restaurar();
  }
});

it("salesforce: conta inexistente é criada com POST", async () => {
  mockar([{ records: [] }, { id: "001NEW", success: true }]);
  try {
    const r = await gravarConta(tokens, empresa);
    expect({ id_externo: "001NEW", acao: "criada" }).toEqual(r);
    expect("POST").toEqual(chamadas[1].init?.method);
  } finally {
    restaurar();
  }
});

it("salesforce: empresa sem nome não chega na API", async () => {
  mockar([]);
  try {
    let falhou = false;
    try {
      await gravarConta(tokens, { ...empresa, name: "   " });
    } catch {
      falhou = true;
    }
    expect(true).toEqual(falhou);
    expect(0).toEqual(chamadas.length);
  } finally {
    restaurar();
  }
});

it(
  "pipedrive: token vai na query e a busca é exact_match por nome",
  async () => {
    mockar([{ data: { items: [{ item: { id: 7, name: "Acme Brindes" } }] } }]);
    try {
      const id = await acharOrganizacao("tok-pd", empresa.name, "acme.com.br");
      expect(7).toEqual(id);
      const url = chamadas[0].url;
      expect(true).toEqual(url.includes("api_token=tok-pd"));
      expect(true).toEqual(url.includes("exact_match=true"));
      // URLSearchParams codifica espaço como "+", que é o aceito em query string.
      expect("Acme Brindes").toEqual(new URL(url).searchParams.get("term"));
    } finally {
      restaurar();
    }
  },
);

it("pipedrive: nome diferente do pesquisado é descartado", async () => {
  mockar([
    { data: { items: [{ item: { id: 7, name: "Acme Brindes Filial" } }] } },
  ]);
  try {
    expect(null).toEqual(await acharOrganizacao("tok", empresa.name, null));
  } finally {
    restaurar();
  }
});

it(
  "pipedrive: cria quando não existe e atualiza (PUT) quando existe",
  async () => {
    mockar([{ data: { items: [] } }, { data: { id: 9 } }]);
    try {
      const novo = await gravarOrganizacao("tok", empresa);
      expect({ id_externo: "9", acao: "criada" }).toEqual(novo);
      expect("POST").toEqual(chamadas[1].init?.method);
    } finally {
      restaurar();
    }

    mockar([
      { data: { items: [{ item: { id: 9, name: "Acme Brindes" } }] } },
      { data: { id: 9 } },
    ]);
    try {
      const existente = await gravarOrganizacao("tok", empresa);
      expect({ id_externo: "9", acao: "atualizada" }).toEqual(existente);
      expect(true).toEqual(chamadas[1].url.includes("/organizations/9"));
      expect("PUT").toEqual(chamadas[1].init?.method);
    } finally {
      restaurar();
    }
  },
);

it("pipedrive: empresa sem nome não chega na API", async () => {
  mockar([]);
  try {
    let falhou = false;
    try {
      await gravarOrganizacao("tok", { ...empresa, name: "  " });
    } catch {
      falhou = true;
    }
    expect(true).toEqual(falhou);
    expect(0).toEqual(chamadas.length);
  } finally {
    restaurar();
  }
});
