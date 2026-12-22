import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { createElement } from "react";

/**
 * A-134/A-124: "Pedidos LGPD do titular sem teste do fluxo. Só o cálculo de
 * atraso é testado." O hook que registra, exporta e apaga dado de titular
 * (prazo legal de 30 dias, art. 18) não tinha teste nenhum — nem do pedido,
 * nem do download do comprovante, nem do recibo do apagamento.
 *
 * Estes testes exercitam o caminho real: qual RPC é chamada, com que
 * argumentos, o que vai para o toast e o que é baixado.
 */
const rpcMock = vi.fn();
const toastMock = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: (...args: unknown[]) => rpcMock(...args) },
}));

vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1", activeOrg: null, setActive: () => {} }),
}));

vi.mock("@/hooks/use-toast", () => ({
  toast: (...args: unknown[]) => toastMock(...args),
}));

import { useDsar } from "../useDsar";

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client: qc }, children);
}

/** Captura o que o navegador baixaria, sem tocar em disco. */
function espiarDownload() {
  const criados: string[] = [];
  const baixados: { nome: string; conteudo: string }[] = [];
  const blobs = new Map<string, Blob>();

  const criar = vi.fn((blob: Blob) => {
    const url = `blob:${criados.length}`;
    criados.push(url);
    blobs.set(url, blob);
    return url;
  });
  const revogar = vi.fn();
  // jsdom não implementa nenhum dos dois.
  (URL as unknown as { createObjectURL: unknown }).createObjectURL = criar;
  (URL as unknown as { revokeObjectURL: unknown }).revokeObjectURL = revogar;

  const clickOriginal = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    const blob = blobs.get(this.getAttribute("href") ?? "");
    baixados.push({ nome: this.getAttribute("download") ?? "", conteudo: "" });
    if (blob) {
      // `Blob.text()` é assíncrono; o conteúdo é lido depois, no teste.
      (baixados[baixados.length - 1] as { blob?: Blob }).blob = blob;
    }
  };

  return {
    baixados: baixados as ({ nome: string; blob?: Blob })[],
    revogar,
    restaurar: () => {
      HTMLAnchorElement.prototype.click = clickOriginal;
    },
  };
}

describe("useDsar", () => {
  let download: ReturnType<typeof espiarDownload>;

  beforeEach(() => {
    rpcMock.mockReset();
    toastMock.mockReset();
    rpcMock.mockResolvedValue({ data: [], error: null });
    download = espiarDownload();
  });

  afterEach(() => download.restaurar());

  it("lista os pedidos e os alertas de prazo da organização ativa", async () => {
    const pedido = {
      id: "req-1",
      request_type: "access",
      subject_email: "alvo@exemplo.com",
      status: "pending",
      days_remaining: 12,
      is_overdue: false,
    };
    rpcMock.mockImplementation((fn: string) =>
      Promise.resolve({
        data: fn === "list_dsar_requests" ? [pedido] : [{ id: "req-1", days_remaining: 2 }],
        error: null,
      }),
    );

    const { result } = renderHook(() => useDsar(), { wrapper });

    await waitFor(() => expect(result.current.requests).toHaveLength(1));
    expect(result.current.requests[0].subject_email).toBe("alvo@exemplo.com");
    await waitFor(() => expect(result.current.slaAlerts).toHaveLength(1));
    expect(rpcMock).toHaveBeenCalledWith("list_dsar_requests", { _org_id: "org-1" });
    // 7 dias é a antecedência do aviso: mudar isso muda o que o painel alerta.
    expect(rpcMock).toHaveBeenCalledWith("dsar_sla_alerts", { _org_id: "org-1", _within_days: 7 });
  });

  it("registra o pedido do titular e avisa que o prazo de 30 dias começou", async () => {
    const { result } = renderHook(() => useDsar(), { wrapper });
    rpcMock.mockResolvedValue({ data: "req-novo", error: null });

    await act(async () => {
      await result.current.createRequest.mutateAsync({
        requestType: "erasure",
        subjectEmail: "alvo@exemplo.com",
        subjectHandles: ["@alvo"],
      });
    });

    expect(rpcMock).toHaveBeenCalledWith("create_dsar_request", {
      _org_id: "org-1",
      _request_type: "erasure",
      _subject_email: "alvo@exemplo.com",
      _subject_name: undefined,
      _legal_basis: undefined,
      _notes: undefined,
      _subject_handles: ["@alvo"],
      _subject_urls: undefined,
    });
    expect(toastMock).toHaveBeenCalledWith(
      expect.objectContaining({ description: "Prazo legal de 30 dias iniciado." }),
    );
  });

  it("falha ao registrar mostra o erro do banco em vez de silenciar", async () => {
    const { result } = renderHook(() => useDsar(), { wrapper });
    rpcMock.mockResolvedValue({ data: null, error: { message: "Acesso negado" } });

    await act(async () => {
      await expect(
        result.current.createRequest.mutateAsync({
          requestType: "access",
          subjectEmail: "alvo@exemplo.com",
        }),
      ).rejects.toBeTruthy();
    });

    expect(toastMock).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Falha ao registrar pedido", variant: "destructive" }),
    );
  });

  it("atender pedido de acesso baixa o comprovante com o que o banco devolveu", async () => {
    const { result } = renderHook(() => useDsar(), { wrapper });
    rpcMock.mockResolvedValue({
      data: { status: "completed", request_type: "access", result: { profiles: [{ id: "u1" }] } },
      error: null,
    });

    await act(async () => {
      await result.current.fulfill("req-1");
    });

    expect(rpcMock).toHaveBeenCalledWith("fulfill_dsar_request", {
      _org_id: "org-1",
      _request_id: "req-1",
      _notes: undefined,
    });
    expect(download.baixados).toHaveLength(1);
    expect(download.baixados[0].nome).toMatch(/^dsar-access-\d{4}-\d{2}-\d{2}\.json$/);
    await expect(download.baixados[0].blob?.text()).resolves.toContain('"profiles"');
    expect(download.revogar).toHaveBeenCalled();
  });

  it("apagamento mostra no aviso o que saiu de cada lugar (A-158)", async () => {
    const { result } = renderHook(() => useDsar(), { wrapper });
    rpcMock.mockResolvedValue({
      data: {
        status: "completed",
        request_type: "erasure",
        result: { counts: { companies: 1, campaign_replies: 2, stakeholders: 0 } },
      },
      error: null,
    });

    await act(async () => {
      await result.current.fulfill("req-2");
    });

    const aviso = toastMock.mock.calls.at(-1)?.[0] as { title: string; description: string };
    expect(aviso.title).toBe("Pedido atendido");
    // Só o que teve linha apagada entra no resumo.
    expect(aviso.description).toContain("Comprovante baixado.");
    expect(aviso.description).not.toContain("stakeholders");
    expect(aviso.description).toMatch(/1|2/);
  });

  it("pedido já atendido não baixa nada duas vezes e avisa que já estava pronto", async () => {
    const { result } = renderHook(() => useDsar(), { wrapper });
    rpcMock.mockResolvedValue({ data: { status: "already_completed" }, error: null });

    await act(async () => {
      await result.current.fulfill("req-3");
    });

    expect(download.baixados).toHaveLength(0);
    expect(toastMock).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Pedido já atendido" }),
    );
  });

  it("falha ao atender não derruba a tela e libera o botão", async () => {
    const { result } = renderHook(() => useDsar(), { wrapper });
    rpcMock.mockResolvedValue({ data: null, error: { message: "sem permissao" } });

    await act(async () => {
      await result.current.fulfill("req-4");
    });

    expect(toastMock).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Falha ao atender pedido", variant: "destructive" }),
    );
    expect(result.current.busyId).toBeNull();
  });

  it("pré-visualizar portabilidade exporta sem registrar pedido", async () => {
    const { result } = renderHook(() => useDsar(), { wrapper });
    rpcMock.mockResolvedValue({ data: { companies: [] }, error: null });

    await act(async () => {
      await result.current.previewSubject("alvo@exemplo.com", ["@alvo"], ["https://x/y"]);
    });

    expect(rpcMock).toHaveBeenCalledWith("export_subject_data", {
      _org_id: "org-1",
      _subject_email: "alvo@exemplo.com",
      _subject_handles: ["@alvo"],
      _subject_urls: ["https://x/y"],
    });
    // Nenhum pedido é criado: a prévia não dispara o prazo legal.
    expect(rpcMock).not.toHaveBeenCalledWith("create_dsar_request", expect.anything());
    expect(download.baixados[0].nome).toMatch(/^titular-\d{4}-\d{2}-\d{2}\.json$/);
  });
});
