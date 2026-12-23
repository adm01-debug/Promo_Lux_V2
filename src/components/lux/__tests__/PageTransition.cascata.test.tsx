import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { MotionSection, PageTransition } from "@/components/lux/PageTransition";

describe("PageTransition em cascata", () => {
  it("desenha a página com as seções dentro", () => {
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
});
