import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const { invocar, atualizarUsuario, toast } = vi.hoisted(() => ({
  invocar: vi.fn(),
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
    }),
    functions: { invoke: invocar },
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
    invocar.mockReset().mockResolvedValue({ data: { avatarUrl: "https://cdn/avatars/u-1/avatar.png?v=1" }, error: null });
    atualizarUsuario.mockReset().mockResolvedValue({ error: null });
    toast.mockReset();
  });

  it("manda a imagem para a edge function e grava a URL devolvida no perfil", async () => {
    renderizar();
    escolherArquivo(arquivo("foto.png", "image/png", 1024));
    await waitFor(() => expect(invocar).toHaveBeenCalledTimes(1));
    const [nome, opcoes] = invocar.mock.calls[0];
    expect(nome).toBe("profile-avatar");
    expect(opcoes.body).toMatchObject({ action: "upload", contentType: "image/png" });
    expect((opcoes.body as { base64: string }).base64.length).toBeGreaterThan(0);
    await waitFor(() =>
      expect(atualizarUsuario).toHaveBeenCalledWith({
        data: { avatar_url: "https://cdn/avatars/u-1/avatar.png?v=1" },
      }),
    );
    expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: "Avatar atualizado" }));
  });

  it("recusa formato fora da lista sem chamar a funcao", async () => {
    renderizar();
    escolherArquivo(arquivo("doc.pdf", "application/pdf", 1024));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.objectContaining({ variant: "destructive" })));
    expect(invocar).not.toHaveBeenCalled();
  });

  it("recusa arquivo acima de 2 MB", async () => {
    renderizar();
    escolherArquivo(arquivo("grande.jpg", "image/jpeg", 3 * 1024 * 1024));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: "Arquivo muito grande" })));
    expect(invocar).not.toHaveBeenCalled();
  });

  it("traduz o codigo de erro da funcao para mensagem legivel", async () => {
    invocar.mockResolvedValue({ data: { error: "tipo_nao_suportado" }, error: null });
    renderizar();
    escolherArquivo(arquivo("foto.png", "image/png", 1024));
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Não foi possível enviar o avatar", description: "Use PNG, JPG ou WEBP." }),
      ),
    );
  });

  it("mostra as iniciais quando ainda nao ha avatar", async () => {
    renderizar();
    expect(await screen.findByText("AS")).toBeInTheDocument();
  });
});
