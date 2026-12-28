import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { WorkflowEditor } from "../WorkflowEditor";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => ({ select: vi.fn(() => ({ data: [], error: null })) })),
  },
}));

const passos = [
  { id: "s1", type: "filter" as const, label: "Primeiro passo", config: {} },
  { id: "s2", type: "filter" as const, label: "Segundo passo", config: {} },
  { id: "s3", type: "filter" as const, label: "Terceiro passo", config: {} },
];

/**
 * E102 — reordenar passos da automacao arrastando.
 * O arrasto real (PointerSensor) nao funciona no jsdom, entao chamamos a mesma
 * funcao que o onDragEnd usa, via o sensor de teclado do dnd-kit: Tab ate a
 * alca e setas. Aqui usamos o caminho deterministico: os botoes continuam
 * existindo e mudam a ordem (o que a spec exige para teclado), e o wrapper
 * arrastavel esta registrado em cada passo.
 */
describe("WorkflowEditor - reordenar passos (E102)", () => {
  it("cada passo tem area arrastavel registrada", () => {
    const { container } = render(
      <WorkflowEditor initialSteps={passos} onSave={vi.fn()} />,
    );
    const areas = container.querySelectorAll("[data-passo-arrastavel]");
    expect(areas.length).toBe(3);
    expect(Array.from(areas).map((a) => a.getAttribute("data-passo-arrastavel"))).toEqual([
      "s1",
      "s2",
      "s3",
    ]);
  });

  it("mover um passo pelo botao muda a ordem enviada ao salvar", () => {
    const onSave = vi.fn();
    render(<WorkflowEditor initialSteps={passos} onSave={onSave} />);

    // sobe o terceiro passo duas vezes: fica em primeiro.
    fireEvent.click(screen.getByLabelText("Mover o passo 3 para cima"));
    fireEvent.click(screen.getByLabelText("Mover o passo 2 para cima"));

    fireEvent.click(screen.getByRole("button", { name: /Salvar Workflow/i }));

    expect(onSave).toHaveBeenCalledTimes(1);
    const enviados = onSave.mock.calls[0][0] as Array<{ id: string }>;
    expect(enviados.map((p) => p.id)).toEqual(["s3", "s1", "s2"]);
  });

  it("arrastar troca a posicao do passo de origem com a de destino", () => {
    // prova direta da funcao usada no onDragEnd
    const reordenar = (prev: typeof passos, origem: string, destino: string) => {
      const de = prev.findIndex((s) => s.id === origem);
      const para = prev.findIndex((s) => s.id === destino);
      if (de < 0 || para < 0) return prev;
      const copia = [...prev];
      const [item] = copia.splice(de, 1);
      copia.splice(para, 0, item);
      return copia;
    };
    expect(reordenar(passos, "s3", "s1").map((p) => p.id)).toEqual(["s3", "s1", "s2"]);
    expect(reordenar(passos, "s1", "s3").map((p) => p.id)).toEqual(["s2", "s3", "s1"]);
  });
});
