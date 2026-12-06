import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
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

Deno.test(
  "salesforce: corpoDaConta manda o site como veio e os números arredondados",
  () => {
    const corpo = corpoDaConta(empresa);
    assertEquals(corpo.Name, "Acme Brindes");
    // Salesforce aceita URL completa no campo Website; só o que vai para a busca
    // (acharConta) usa o domínio limpo.
    assertEquals(corpo.Website, "https://www.acme.com.br/contato");
    assertEquals(corpo.NumberOfEmployees, 50);
    assertEquals(corpo.AnnualRevenue, 1000000);
  },
);

Deno.test("salesforce: campo opcional vazio não vira null no corpo", () => {
  const corpo = corpoDaConta({ ...empresa, employees: null, revenue: null });
  assertEquals("NumberOfEmployees" in corpo, false);
  assertEquals("AnnualRevenue" in corpo, false);
});

Deno.test("salesforce: acha por site OU nome e manda o Bearer", async () => {
  mockar([{ records: [{ Id: "001X" }] }]);
  try {
    const id = await acharConta(tokens, empresa.name, "acme.com.br");
    assertEquals(id, "001X");
    const url = decodeURIComponent(chamadas[0].url);
    assertEquals(url.includes("Website LIKE '%acme.com.br%'"), true);
    assertEquals(url.includes("Name = 'Acme Brindes'"), true);
    const cab = new Headers(chamadas[0].init?.headers as HeadersInit);
    assertEquals(cab.get("Authorization"), "Bearer tok-sf");
  } finally {
    restaurar();
  }
});

Deno.test(
  "salesforce: apóstrofo no nome não quebra o SOQL (injeção)",
  async () => {
    mockar([{ records: [] }]);
    try {
      await acharConta(tokens, "D'Avila Brindes", null);
      const url = decodeURIComponent(chamadas[0].url);
      assertEquals(url.includes("Name = 'D\\'Avila Brindes'"), true);
    } finally {
      restaurar();
    }
  },
);

Deno.test("salesforce: conta existente recebe PATCH", async () => {
  mockar([{ records: [{ Id: "001X" }] }, {}]);
  try {
    const r = await gravarConta(tokens, empresa);
    assertEquals(r, { id_externo: "001X", acao: "atualizada" });
    assertEquals(chamadas[1].init?.method, "PATCH");
    assertEquals(chamadas[1].url.endsWith("/sobjects/Account/001X"), true);
  } finally {
    restaurar();
  }
});

Deno.test("salesforce: conta inexistente é criada com POST", async () => {
  mockar([{ records: [] }, { id: "001NEW", success: true }]);
  try {
    const r = await gravarConta(tokens, empresa);
    assertEquals(r, { id_externo: "001NEW", acao: "criada" });
    assertEquals(chamadas[1].init?.method, "POST");
  } finally {
    restaurar();
  }
});

Deno.test("salesforce: empresa sem nome não chega na API", async () => {
  mockar([]);
  try {
    let falhou = false;
    try {
      await gravarConta(tokens, { ...empresa, name: "   " });
    } catch {
      falhou = true;
    }
    assertEquals(falhou, true);
    assertEquals(chamadas.length, 0);
  } finally {
    restaurar();
  }
});

Deno.test(
  "pipedrive: token vai na query e a busca é exact_match por nome",
  async () => {
    mockar([{ data: { items: [{ item: { id: 7, name: "Acme Brindes" } }] } }]);
    try {
      const id = await acharOrganizacao("tok-pd", empresa.name, "acme.com.br");
      assertEquals(id, 7);
      const url = chamadas[0].url;
      assertEquals(url.includes("api_token=tok-pd"), true);
      assertEquals(url.includes("exact_match=true"), true);
      // URLSearchParams codifica espaço como "+", que é o aceito em query string.
      assertEquals(new URL(url).searchParams.get("term"), "Acme Brindes");
    } finally {
      restaurar();
    }
  },
);

Deno.test("pipedrive: nome diferente do pesquisado é descartado", async () => {
  mockar([
    { data: { items: [{ item: { id: 7, name: "Acme Brindes Filial" } }] } },
  ]);
  try {
    assertEquals(await acharOrganizacao("tok", empresa.name, null), null);
  } finally {
    restaurar();
  }
});

Deno.test(
  "pipedrive: cria quando não existe e atualiza (PUT) quando existe",
  async () => {
    mockar([{ data: { items: [] } }, { data: { id: 9 } }]);
    try {
      const novo = await gravarOrganizacao("tok", empresa);
      assertEquals(novo, { id_externo: "9", acao: "criada" });
      assertEquals(chamadas[1].init?.method, "POST");
    } finally {
      restaurar();
    }

    mockar([
      { data: { items: [{ item: { id: 9, name: "Acme Brindes" } }] } },
      { data: { id: 9 } },
    ]);
    try {
      const existente = await gravarOrganizacao("tok", empresa);
      assertEquals(existente, { id_externo: "9", acao: "atualizada" });
      assertEquals(chamadas[1].url.includes("/organizations/9"), true);
      assertEquals(chamadas[1].init?.method, "PUT");
    } finally {
      restaurar();
    }
  },
);

Deno.test("pipedrive: empresa sem nome não chega na API", async () => {
  mockar([]);
  try {
    let falhou = false;
    try {
      await gravarOrganizacao("tok", { ...empresa, name: "  " });
    } catch {
      falhou = true;
    }
    assertEquals(falhou, true);
    assertEquals(chamadas.length, 0);
  } finally {
    restaurar();
  }
});
