import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { MotionSection, PageTransition } from "@/components/lux/PageTransition";

describe("PageTransition em cascata", () => {
  it("desenha a p?gina com as se??es dentro", () => {
    const { container } = render(
      <PageTransition viewKey="deals">
        <MotionSection className="bloco-1">A</MotionSection>
        <MotionSection className="bloco-2">B</MotionSection>
      </PageTransition>,
    );
    expect(container.textContent).toContain("A");
    expect(container.textContent).toContain("B");
    expect(container.querySelectorAll(".bloco-1, .bloco-2")).toHaveLength(2);
  });

  it("MotionSection desenha os filhos e repassa a classe", () => {
    const { container } = render(
      <MotionSection className="bloco">conteudo</MotionSection>,
    );
    expect(container.textContent).toBe("conteudo");
    expect(container.querySelector(".bloco")).not.toBeNull();
  });
});
