import { describe, expect, it } from "vitest";
import { WORKFLOW_TEMPLATES, passosDoModelo } from "@/components/automation/workflow-templates";
import {
  TIPOS_DE_PASSO_DE_ACAO,
  executarPassosDeAcao,
  type ContextoExecucao,
  type EmpresaDoPasso,
  type ExecutorDePassos,
  type ResultadoPasso,
} from "../../../../supabase/functions/_shared/workflow-steps";
import { WORKFLOW_PHASES } from "../../../../supabase/functions/_shared/workflow-phases";

describe("modelos de workflow", () => {
  it("todo modelo tem passos e nome proprio", () => {
    for (const t of WORKFLOW_TEMPLATES) {
      expect(t.passos.length).toBeGreaterThan(0);
      expect(t.nome.length).toBeGreaterThan(0);
      expect(t.descricao.length).toBeGreaterThan(0);
    }
    expect(new Set(WORKFLOW_TEMPLATES.map((t) => t.id)).size).toBe(WORKFLOW_TEMPLATES.length);
  });

  it("todo modelo declara fase, e so passo de acao fica sem", () => {
    for (const t of WORKFLOW_TEMPLATES) {
      expect(t.passos.some((p) => p.phase)).toBe(true);
      for (const p of t.passos) {
        if (p.phase) expect(WORKFLOW_PHASES as readonly string[]).toContain(p.phase);
        else expect(TIPOS_DE_PASSO_DE_ACAO as readonly string[]).toContain(p.type);
      }
    }
  });

  it("clonar troca os ids e nao compartilha o config", () => {
    const t = WORKFLOW_TEMPLATES[0];
    const a = passosDoModelo(t);
    const b = passosDoModelo(t);
    expect(a[0].id).not.toBe(t.passos[0].id);
    expect(new Set([...a, ...b].map((p) => p.id)).size).toBe(a.length + b.length);
    expect(a[0].config).not.toBe(t.passos[0].config);
  });

  // E041: o modelo roda no motor de verdade, nao so aparece no seletor.
  const rodarCadencia = async (empresas: EmpresaDoPasso[], responderam: string[] = []) => {
    const { passos } = WORKFLOW_TEMPLATES.find((t) => t.id === "cadencia-pos-coleta")!;
    const enviados: string[][] = [];
    const avisos: string[] = [];
    const exec: ExecutorDePassos = {
      enviarEmail: async () => {
        throw new Error("a cadencia escreve para todas");
      },
      enviarEmailParaTodas: async (envios) => {
        enviados.push(envios.map((e) => `${e.acao.para}: ${e.acao.assunto}`));
        for (const e of envios) expect(e.acao.corpo).not.toContain("{");
        return { enviados: envios.length, jaContatadas: 0, via: "teste" };
      },
      notificar: async (acao) => void avisos.push(acao.mensagem),
      entregarWebhook: async () => {},
      marcarTag: async () => 0,
      esperar: async (ms) => `${ms} ms`,
    };
    const ctx: ContextoExecucao = {
      empresas,
      variaveis: {},
      emailPadrao: "eu@minhaempresa.com",
      condicaoFalsa: false,
    };
    const falhas = (r: ResultadoPasso[]) => r.filter((x) => x.status === "failed");
    expect(falhas(await executarPassosDeAcao(passos, ctx, exec))).toEqual([]);
    const pausa = ctx.pausadoEm;
    if (pausa) {
      ctx.pausadoEm = null;
      ctx.empresas = ctx.empresas.map((e) => ({ ...e, respondeu: responderam.includes(String(e.id)) }));
      expect(falhas(await executarPassosDeAcao(passos.slice(pausa.indice + 1), ctx, exec))).toEqual([]);
    }
    return { enviados, avisos, pausa };
  };
  const empresas = [
    { id: "a", name: "Sem e-mail" },
    { id: "b", name: "Acme", email: "contato@acme.com" },
    { id: "c", name: "Beta", email: "oi@beta.com" },
  ];

  it("cadencia escreve para todas e insiste so com quem nao respondeu", async () => {
    const r = await rodarCadencia(empresas, ["b"]);
    expect(r.enviados).toEqual([
      ["contato@acme.com: Uma ideia para Acme", "oi@beta.com: Uma ideia para Beta"],
      ["oi@beta.com: Sobre os brindes para a Beta"],
    ]);
    expect(r.pausa?.aguardar_ms).toBe(2 * 86_400_000);
    expect(r.avisos).toHaveLength(1);
  });

  it("se todas responderam, ninguem recebe insistencia", async () => {
    const r = await rodarCadencia(empresas, ["b", "c"]);
    expect(r.enviados).toHaveLength(1);
    expect(r.avisos).toEqual([]);
  });

  it("sem nenhum e-mail a cadencia termina sem escrever nem esperar", async () => {
    const r = await rodarCadencia([empresas[0]]);
    expect(r.enviados).toEqual([]);
    expect(r.pausa ?? null).toBeNull();
    expect(r.avisos).toEqual([]);
  });
});
