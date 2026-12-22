import { describe, it, expect } from "vitest";
import { motivoDeFalhaAoCriarMeta } from "@/hooks/useSalesGoals";

describe("motivoDeFalhaAoCriarMeta (A-118)", () => {
  it("explica meta repetida", () => {
    expect(motivoDeFalhaAoCriarMeta('duplicate key value violates unique constraint "sales_goals_unique_scope"')).toBe(
      "Já existe uma meta com esse dono, período e métrica.",
    );
  });

  it("explica recusa de permissão em vez de mostrar o erro do Postgres", () => {
    expect(
      motivoDeFalhaAoCriarMeta('new row violates row-level security policy for table "sales_goals"'),
    ).toBe("Seu perfil não pode criar metas. Peça a um administrador da empresa.");
  });

  it("explica sessão perdida quando o autor da meta vem vazio", () => {
    expect(
      motivoDeFalhaAoCriarMeta('null value in column "user_id" of relation "sales_goals" violates not-null constraint'),
    ).toBe("Sessão expirada: entre de novo para criar a meta.");
  });

  it("mantém a mensagem original quando não reconhece a falha", () => {
    expect(motivoDeFalhaAoCriarMeta("timeout")).toBe("timeout");
  });
});
