import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const { upload, getPublicUrl, remove, list, atualizarPerfil, atualizarUsuario, toast } = vi.hoisted(() => ({
  upload: vi.fn(),
  getPublicUrl: vi.fn(),
  remove: vi.fn(),
  list: vi.fn(),
  atualizarPerfil: vi.fn(),
  atualizarUsuario: vi.fn(),
  toast: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: () => Promise.resolve({ data: { avatar_url: null } }),
        }),
      }),
      update: () => ({ eq: () => ({ select: atualizarPerfil }) }),
    }),
    storage: {
      from: () => ({ upload, getPublicUrl, remove, list }),
    },
    auth: { updateUser: atualizarUsuario },
  },
}));

vi.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({ user: { id: "u-1", email: "ana@lux.ai" } }),
}));

vi.mock("@/hooks/use-toast", () => ({ toast: (...args: unknown[]) => toast(...args) }));

import { AvatarUploader } from "@/components/lux/settings/AvatarUploader";

const renderizar = () => render(<AvatarUploader nome="Ana Souza" />);

const escolherArquivo = (arquivo: File) => {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(input, { target: { files: [arquivo] } });
};

const arquivo = (nome: string, tipo: string, bytes: number) => {
  const f = new File(["x"], nome, { type: tipo });
  Object.defineProperty(f, "size", { value: bytes });
  return f;
};

describe("AvatarUploader (F25)", () => {
  beforeEach(() => {
    upload.mockReset().mockResolvedValue({ error: null });
    getPublicUrl.mockReset().mockReturnValue({ data: { publicUrl: "https://cdn/avatars/u-1/avatar.png" } });
    remove.mockReset().mockResolvedValue({ error: null });
    list.mockReset().mockResolvedValue({ data: [{ name: "avatar.png" }], error: null });
    atualizarPerfil.mockReset().mockResolvedValue({ data: [{ id: "u-1" }], error: null });
    atualizarUsuario.mockReset().mockResolvedValue({ error: null });
    toast.mockReset();
  });

  it("envia na pasta do proprio usuario e grava perfil + metadata", async () => {
    renderizar();
    escolherArquivo(arquivo("foto.png", "image/png", 1024));
    await waitFor(() => expect(upload).toHaveBeenCalledTimes(1));
    expect(upload.mock.calls[0][0]).toBe("u-1/avatar.png");
    expect(upload.mock.calls[0][2]).toMatchObject({ upsert: true, contentType: "image/png" });
    await waitFor(() =>
      expect(atualizarUsuario).toHaveBeenCalledWith({
        data: { avatar_url: expect.stringContaining("https://cdn/avatars/u-1/avatar.png?v=") },
      }),
    );
  });

  it("recusa formato fora da lista sem tocar no storage", async () => {
    renderizar();
    escolherArquivo(arquivo("doc.pdf", "application/pdf", 1024));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.objectContaining({ variant: "destructive" })));
    expect(upload).not.toHaveBeenCalled();
  });

  it("recusa arquivo acima de 2 MB", async () => {
    renderizar();
    escolherArquivo(arquivo("grande.jpg", "image/jpeg", 3 * 1024 * 1024));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: "Arquivo muito grande" })));
    expect(upload).not.toHaveBeenCalled();
  });

  it("mostra as iniciais quando ainda nao ha avatar", async () => {
    renderizar();
    expect(await screen.findByText("AS")).toBeInTheDocument();
  });
});