import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemberRow, type OrgMember } from "@/components/lux/organizations/MemberRow";

const base: OrgMember = {
  id: "m-1",
  role: "viewer",
  user_id: "11111111-2222-3333-4444-555555555555",
  created_at: "2026-01-01T00:00:00Z",
  scim_active: true,
  profile: { full_name: "Maria Silva", avatar_url: null },
};

const renderRow = (member: OrgMember, onSetActive?: (m: OrgMember, ativo: boolean) => void) =>
  render(
    <MemberRow
      member={member}
      isOwner={false}
      isMe={false}
      isAdmin={true}
      highlightedMemberId={null}
      index={0}
      onRoleChange={() => {}}
      onRemove={() => {}}
      onSetActive={onSetActive}
    />,
  );

describe("MemberRow — suspensao de vinculo", () => {
  it("mostra o selo Suspenso quando scim_active = false", () => {
    renderRow({ ...base, scim_active: false }, () => {});
    expect(screen.getByText("Suspenso")).toBeInTheDocument();
  });

  it("nao mostra o selo Suspenso com vinculo ativo", () => {
    renderRow(base, () => {});
    expect(screen.queryByText("Suspenso")).not.toBeInTheDocument();
  });

  it("pede suspensao (ativo=false) ao clicar com vinculo ativo", async () => {
    const onSetActive = vi.fn();
    renderRow(base, onSetActive);
    await userEvent.click(screen.getByLabelText("Suspender Maria Silva da organizacao"));
    expect(onSetActive).toHaveBeenCalledWith(expect.objectContaining({ id: "m-1" }), false);
  });

  it("pede reativacao (ativo=true) ao clicar com vinculo suspenso", async () => {
    const onSetActive = vi.fn();
    renderRow({ ...base, scim_active: false }, onSetActive);
    await userEvent.click(screen.getByLabelText("Reativar Maria Silva na organizacao"));
    expect(onSetActive).toHaveBeenCalledWith(expect.objectContaining({ id: "m-1" }), true);
  });

  it("nao oferece a acao quando o observador nao pode escrever", () => {
    renderRow(base, undefined);
    expect(screen.queryByLabelText(/Suspender .* da organizacao/)).not.toBeInTheDocument();
  });
});