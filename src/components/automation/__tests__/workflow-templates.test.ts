import { describe, expect, it } from "vitest";
import {
  WORKFLOW_TEMPLATES,
  passosDoModelo,
} from "@/components/automation/workflow-templates";
import { WORKFLOW_PHASES } from "../../../../supabase/functions/_shared/workflow-phases";

describe("modelos de workflow", () => {
  it("todo modelo tem passos e nome proprio", () => {
    for (const t of WORKFLOW_TEMPLATES) {
      expect(t.passos.length).toBeGreaterThan(0);
      expect(t.nome.length).toBeGreaterThan(0);
      expect(t.descricao.length).toBeGreaterThan(0);
    }
    expect(new Set(WORKFLOW_TEMPLATES.map((t) => t.id)).size).toBe(
      WORKFLOW_TEMPLATES.length,
    );
  });

  it("todo passo de modelo tem fase que o motor executa", () => {
    for (const t of WORKFLOW_TEMPLATES) {
      for (const p of t.passos) {
        expect(p.phase).toBeDefined();
        expect(WORKFLOW_PHASES as readonly string[]).toContain(p.phase);
      }
    }
  });

  it("clonar troca os ids e nao compartilha o config", () => {
    const t = WORKFLOW_TEMPLATES[0];
    const a = passosDoModelo(t);
    const b = passosDoModelo(t);
    expect(a[0].id).not.toBe(t.passos[0].id);
    expect(new Set([...a, ...b].map((p) => p.id)).size).toBe(
      a.length + b.length,
    );
    expect(a[0].config).not.toBe(t.passos[0].config);
  });
});
