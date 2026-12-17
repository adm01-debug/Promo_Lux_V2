import { describe, it, expect } from "vitest";
import { classificaAtividade } from "@/hooks/useWorkspaceActivity";

describe("classificaAtividade (A-105)", () => {
  it("convite criado vira 'convite gerado' com o papel", () => {
    expect(
      classificaAtividade({
        action: "create",
        table_name: "organization_invites",
        old_data: null,
        new_data: { role: "manager" },
      }),
    ).toEqual({
      acao: "convite_criado",
      detalhe: "Convite de Gerente gerado.",
    });
  });

  it("revogação é lida pela virada de revoked", () => {
    expect(
      classificaAtividade({
        action: "update",
        table_name: "organization_invites",
        old_data: { role: "viewer", revoked: false },
        new_data: { role: "viewer", revoked: true },
      }),
    ).toEqual({
      acao: "convite_revogado",
      detalhe: "Convite de Viewer cancelado.",
    });
  });

  it("aceite é lido pelo accepted_at que apareceu", () => {
    expect(
      classificaAtividade({
        action: "update",
        table_name: "organization_invites",
        old_data: { role: "sdr", accepted_at: null },
        new_data: { role: "sdr", accepted_at: "2026-12-17T10:00:00Z" },
      }),
    ).toEqual({ acao: "convite_aceito", detalhe: "Convite de SDR aceito." });
  });

  it("renomear o workspace mostra o nome velho e o novo", () => {
    expect(
      classificaAtividade({
        action: "update",
        table_name: "organizations",
        old_data: { name: "Acme" },
        new_data: { name: "Acme Brasil" },
      }),
    ).toEqual({
      acao: "workspace_renomeado",
      detalhe: 'Nome alterado de "Acme" para "Acme Brasil".',
    });
  });

  it("tabela fora do painel é ignorada (membro tem painel próprio)", () => {
    expect(
      classificaAtividade({
        action: "update",
        table_name: "organization_members",
        old_data: { role: "viewer" },
        new_data: { role: "admin" },
      }),
    ).toBeNull();
  });
});
