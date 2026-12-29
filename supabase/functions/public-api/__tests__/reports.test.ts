// Relatorios agregados: os numeros precisam sair iguais aos do export do app,
// e somar apenas a primeira pagina do PostgREST (1000 linhas) daria total
// errado em base grande. Aqui o client e um stub com `range` de verdade, para a
// paginacao ser exercitada e nao apenas descrita.
import {
  assertEquals,
  assert,
} from "https://deno.land/std@0.224.0/assert/mod.ts";
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { RELATORIOS, gerarRelatorio } from "../reports.ts";

type Dados = Record<string, Record<string, unknown>[]>;

function clienteFake(dados: Dados, chamadas: string[] = []): SupabaseClient {
  return {
    from(tabela: string) {
      const linhas = dados[tabela] ?? [];
      const builder = {
        select() {
          return builder;
        },
        eq() {
          return builder;
        },
        range(inicio: number, fim: number) {
          chamadas.push(`${tabela}:${inicio}-${fim}`);
          return Promise.resolve({
            data: linhas.slice(inicio, fim + 1),
            error: null,
          });
        },
      };
      return builder;
    },
  } as unknown as SupabaseClient;
}

Deno.test("relatorios declara os nomes esperados", () => {
  assertEquals(RELATORIOS.length, 7);
  assert(RELATORIOS.includes("summary"));
  assert(RELATORIOS.includes("workflows"));
});

Deno.test(
  "summary soma empresas, raspagens, workflows e campanhas",
  async () => {
    const client = clienteFake({
      companies: [
        { sector: "Tecnologia", ipc_score: 80, enriched: true, source: "cnpj" },
        {
          sector: "Tecnologia",
          ipc_score: 60,
          enriched: false,
          source: "gmaps",
        },
        { sector: null, ipc_score: null, enriched: false, source: null },
      ],
      scrape_jobs: [
        { status: "completed", results_count: 10 },
        { status: "failed", results_count: 0 },
      ],
      workflows: [
        {
          status: "active",
          leads_processed: 40,
          leads_qualified: 10,
          success_rate: 25,
        },
      ],
      campaigns: [
        {
          name: "Q4",
          prospects: 100,
          sent: 90,
          opened: 40,
          replied: 8,
          meetings: 2,
        },
      ],
    });

    const { data, erro } = await gerarRelatorio(
      client,
      "summary",
      "organization_id",
      "org-1",
    );
    assertEquals(erro, null);
    const d = data as Record<string, Record<string, number>>;
    assertEquals(d.empresas.total, 3);
    assertEquals(d.empresas.enriquecidas, 1);
    assertEquals(d.empresas.ipc_medio, 70);
    assertEquals(d.empresas.sem_setor, 1);
    assertEquals(d.raspagens.concluidas, 1);
    assertEquals(d.raspagens.resultados, 10);
    assertEquals(d.workflows.leads_processados, 40);
    assertEquals(d.workflows.taxa_qualificacao, 25);
    assertEquals(d.campanhas.prospects, 100);
  },
);

Deno.test("funnel calcula taxas por etapa sobre os envios", async () => {
  const client = clienteFake({
    campaigns: [
      {
        name: "A",
        prospects: 100,
        sent: 80,
        opened: 40,
        replied: 8,
        meetings: 2,
      },
      {
        name: "B",
        prospects: 50,
        sent: 50,
        opened: 25,
        replied: 5,
        meetings: 5,
      },
    ],
  });

  const { data } = await gerarRelatorio(
    client,
    "funnel",
    "organization_id",
    "org-1",
  );
  const d = data as {
    etapas: Record<string, number>;
    taxas: Record<string, number>;
  };
  assertEquals(d.etapas.prospects, 150);
  assertEquals(d.etapas.enviados, 130);
  assertEquals(d.etapas.reunioes, 7);
  assertEquals(d.taxas.envio, 86.7);
  assertEquals(d.taxas.abertura, 50);
  assertEquals(d.taxas.resposta, 10);
  assertEquals(d.taxas.reuniao, 53.8);
});

Deno.test("sectors agrupa por setor e ordena por volume", async () => {
  const client = clienteFake({
    companies: [
      { sector: "Varejo", ipc_score: 40, enriched: true, source: "cnpj" },
      { sector: "Tecnologia", ipc_score: 90, enriched: true, source: "cnpj" },
      { sector: "Tecnologia", ipc_score: 70, enriched: false, source: "gmaps" },
      { sector: null, ipc_score: null, enriched: false, source: null },
    ],
  });

  const { data } = await gerarRelatorio(
    client,
    "sectors",
    "organization_id",
    "org-1",
  );
  const d = data as {
    total: number;
    itens: Array<{ sector: string; empresas: number; ipc_medio: number }>;
  };
  assertEquals(d.total, 4);
  assertEquals(d.itens[0].sector, "Tecnologia");
  assertEquals(d.itens[0].empresas, 2);
  assertEquals(d.itens[0].ipc_medio, 80);
  assertEquals(d.itens[d.itens.length - 1].sector, "(sem setor)");
});

Deno.test("paginacao soma alem das primeiras 1000 linhas", async () => {
  const empresas: Record<string, unknown>[] = [];
  for (let i = 0; i < 1001; i += 1) {
    empresas.push({
      sector: "Varejo",
      ipc_score: 10,
      enriched: true,
      source: "cnpj",
    });
  }
  const chamadas: string[] = [];
  const client = clienteFake({ companies: empresas }, chamadas);

  const { data } = await gerarRelatorio(
    client,
    "summary",
    "organization_id",
    "org-1",
  );
  const d = data as { empresas: { total: number } };
  assertEquals(d.empresas.total, 1001);
  const paginas = chamadas.filter((c) => c.startsWith("companies:"));
  assertEquals(paginas.length, 2);
  assertEquals(paginas[0], "companies:0-999");
  assertEquals(paginas[1], "companies:1000-1999");
});

Deno.test("workflows agrupa por status com leads e taxa", async () => {
  const client = clienteFake({
    workflows: [
      {
        status: "completed",
        leads_processed: 20,
        leads_qualified: 5,
        success_rate: 25,
      },
      {
        status: "completed",
        leads_processed: 20,
        leads_qualified: 15,
        success_rate: 75,
      },
      {
        status: "failed",
        leads_processed: 0,
        leads_qualified: 0,
        success_rate: 0,
      },
    ],
  });

  const { data } = await gerarRelatorio(
    client,
    "workflows",
    "organization_id",
    "org-1",
  );
  const d = data as {
    itens: Array<{
      status: string;
      workflows: number;
      leads_processados: number;
      taxa_qualificacao: number;
      success_rate_medio: number;
    }>;
  };
  assertEquals(d.itens[0].status, "completed");
  assertEquals(d.itens[0].workflows, 2);
  assertEquals(d.itens[0].leads_processados, 40);
  assertEquals(d.itens[0].taxa_qualificacao, 50);
  assertEquals(d.itens[0].success_rate_medio, 50);
});

Deno.test("erro de leitura nao vira relatorio zerado", async () => {
  const client = {
    from() {
      const builder = {
        select() {
          return builder;
        },
        eq() {
          return builder;
        },
        range() {
          return Promise.resolve({
            data: null,
            error: { message: "permission denied" },
          });
        },
      };
      return builder;
    },
  } as unknown as SupabaseClient;

  const { data, erro } = await gerarRelatorio(
    client,
    "summary",
    "organization_id",
    "org-1",
  );
  assertEquals(data, null);
  assertEquals(erro, "permission denied");
});
