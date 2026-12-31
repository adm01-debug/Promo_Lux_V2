import { describe, expect, it } from "vitest";
import { WORKFLOW_TEMPLATES, passosDoModelo } from "@/components/automation/workflow-templates";
import {
  TIPOS_DE_PASSO_DE_ACAO,
  executarPassosDeAcao,
  type ContextoExecucao,
  type EmpresaDoPasso,
  type ExecutorDePassos,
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
  const rodarCadencia = async (empresas: EmpresaDoPasso[]) => {
    const modelo = WORKFLOW_TEMPLATES.find((t) => t.id === "cadencia-pos-coleta")!;
    const enviados: Array<{ para: string; assunto: string; corpo: string }> = [];
    const avisos: string[] = [];
    const ctx: ContextoExecucao = {
      empresas,
      variaveis: {},
      emailPadrao: "eu@minhaempresa.com",
      condicaoFalsa: false,
    };
    const exec: ExecutorDePassos = {
      enviarEmail: async (acao) => {
        enviados.push(acao);
        return "teste";
      },
      notificar: async (acao) => void avisos.push(acao.mensagem),
      entregarWebhook: async () => {},
      marcarTag: async () => 0,
      esperar: async (ms) => `${ms} ms`,
    };
    const resultados = await executarPassosDeAcao(modelo.passos, ctx, exec);
    const pausa = ctx.pausadoEm;
    ctx.pausadoEm = null;
    await executarPassosDeAcao(modelo.passos.slice((pausa?.indice ?? 99) + 1), ctx, exec);
    return { resultados, enviados, avisos, pausa };
  };

  it("cadencia escreve para quem tem e-mail, espera 2 dias e avisa", async () => {
    const r = await rodarCadencia([
      { id: "a", name: "Sem e-mail" },
      { id: "b", name: "Acme", email: "contato@acme.com" },
    ]);
    expect(r.resultados.filter((x) => x.status === "failed")).toEqual([]);
    expect(r.enviados).toHaveLength(1);
    expect(r.enviados[0]).toMatchObject({ para: "contato@acme.com", assunto: "Uma ideia para Acme" });
    expect(r.enviados[0].corpo).not.toContain("{");
    expect(r.pausa?.aguardar_ms).toBe(2 * 86_400_000);
    expect(r.avisos).toHaveLength(1);
  });

  it("sem nenhum e-mail a cadencia nao escreve para a propria conta", async () => {
    const r = await rodarCadencia([{ id: "a", name: "Sem e-mail" }]);
    expect(r.enviados).toEqual([]);
    expect(r.avisos).toEqual([]);
  });
});
