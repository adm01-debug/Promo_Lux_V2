import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";

// Banco de mentira: uma linha de `profiles` que sobrevive entre montagens.
const banco = vi.hoisted(() => ({
  prefs: {} as Record<string, unknown>,
  gravacoes: 0,
  erroAoGravar: null as { message: string } | null,
  semLinhas: false, // RLS barrando: sem erro e sem linha gravada
  travaLeitura: null as Promise<void> | null,
  travaGravacao: null as Promise<void> | null, // segura só a próxima gravação
}));
const toast = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          single: async () => {
            await banco.travaLeitura;
            return {
              data: { notification_prefs: banco.prefs },
              error: null,
            };
          },
        }),
      }),
      update: (valores: { notification_prefs: Record<string, unknown> }) => ({
        eq: () => ({
          select: async () => {
            const trava = banco.travaGravacao;
            banco.travaGravacao = null;
            await trava;
            if (banco.semLinhas) return { data: [], error: null };
            if (banco.erroAoGravar)
              return { data: null, error: banco.erroAoGravar };
            banco.prefs = valores.notification_prefs;
            banco.gravacoes += 1;
            return { data: [{ id: "u1" }], error: null };
          },
        }),
      }),
    }),
  },
}));
vi.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({ user: { id: "u1" } }),
}));
vi.mock("@/hooks/use-toast", () => ({ toast }));

const { useLushaNotifPrefs, DEFAULT_LUSHA_NOTIF_PREFS } =
  await import("../useLushaNotifPrefs");

const CHAVE_ANTIGA = "lusha-dm:notif-prefs:v1";

beforeEach(() => {
  banco.prefs = { email_notifs: false };
  banco.gravacoes = 0;
  banco.erroAoGravar = null;
  banco.semLinhas = false;
  banco.travaLeitura = null;
  banco.travaGravacao = null;
  toast.mockReset();
  localStorage.clear();
});

function trava() {
  let soltar!: () => void;
  const promessa = new Promise<void>((resolver) => (soltar = resolver));
  return { promessa, soltar };
}

describe("useLushaNotifPrefs (E051)", () => {
  it("grava na conta sem apagar as outras chaves e rele em outra montagem", async () => {
    const primeira = renderHook(() => useLushaNotifPrefs());

    act(() =>
      primeira.result.current[1]((p) => ({ ...p, notifyOnCancel: true })),
    );

    await waitFor(() =>
      expect(banco.prefs).toEqual({
        email_notifs: false,
        lusha_dm: { ...DEFAULT_LUSHA_NOTIF_PREFS, notifyOnCancel: true },
      }),
    );
    primeira.unmount();

    const segunda = renderHook(() => useLushaNotifPrefs());
    await waitFor(() =>
      expect(segunda.result.current[0].notifyOnCancel).toBe(true),
    );
  });

  it("migra o valor antigo do navegador uma unica vez", async () => {
    localStorage.setItem(CHAVE_ANTIGA, JSON.stringify({ inAppEnabled: false }));

    const { result, unmount } = renderHook(() => useLushaNotifPrefs());

    await waitFor(() => expect(result.current[0].inAppEnabled).toBe(false));
    expect(banco.prefs.lusha_dm).toEqual({
      ...DEFAULT_LUSHA_NOTIF_PREFS,
      inAppEnabled: false,
    });
    expect(banco.prefs.email_notifs).toBe(false);
    expect(localStorage.getItem(CHAVE_ANTIGA)).toBeNull();
    unmount();

    const outra = renderHook(() => useLushaNotifPrefs());
    await waitFor(() =>
      expect(outra.result.current[0].inAppEnabled).toBe(false),
    );
    expect(banco.gravacoes).toBe(1);
  });

  it("o que esta na conta vence o que sobrou no navegador", async () => {
    banco.prefs = { lusha_dm: { thresholdMs: 60_000 } };
    localStorage.setItem(CHAVE_ANTIGA, JSON.stringify({ thresholdMs: 1_000 }));

    const { result } = renderHook(() => useLushaNotifPrefs());

    await waitFor(() => expect(result.current[0].thresholdMs).toBe(60_000));
    expect(banco.gravacoes).toBe(0);
  });

  it("se a gravacao falha, avisa e nao descarta o valor antigo", async () => {
    banco.erroAoGravar = { message: "sem permissao" };
    localStorage.setItem(
      CHAVE_ANTIGA,
      JSON.stringify({ nativeEnabled: false }),
    );
    vi.spyOn(console, "warn").mockImplementation(() => {});

    const { result } = renderHook(() => useLushaNotifPrefs());
    await waitFor(() => expect(result.current[0].nativeEnabled).toBe(false));

    act(() => result.current[1]((p) => ({ ...p, hiddenTabOnly: true })));

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Preferência não salva" }),
      ),
    );
    expect(localStorage.getItem(CHAVE_ANTIGA)).not.toBeNull();
  });

  it("navegador so com os padroes nao ocupa a conta", async () => {
    localStorage.setItem(
      CHAVE_ANTIGA,
      JSON.stringify(DEFAULT_LUSHA_NOTIF_PREFS),
    );

    renderHook(() => useLushaNotifPrefs());

    await waitFor(() => expect(localStorage.getItem(CHAVE_ANTIGA)).toBeNull());
    expect(banco.gravacoes).toBe(0);
    expect(banco.prefs).toEqual({ email_notifs: false });
  });

  it("duas mudancas seguidas ficam as duas, mesmo com a primeira lenta", async () => {
    const lenta = trava();
    banco.travaGravacao = lenta.promessa;
    const { result } = renderHook(() => useLushaNotifPrefs());

    act(() => result.current[1]((p) => ({ ...p, notifyOnCancel: true })));
    act(() => result.current[1]((p) => ({ ...p, hiddenTabOnly: true })));
    // Sem fila, a segunda gravaria aqui e a primeira passaria por cima.
    await new Promise((r) => setTimeout(r, 20));
    lenta.soltar();

    await waitFor(() => expect(banco.gravacoes).toBe(2));
    expect(banco.prefs.lusha_dm).toMatchObject({
      notifyOnCancel: true,
      hiddenTabOnly: true,
    });
  });

  it("mudanca feita antes de a leitura chegar continua na tela", async () => {
    banco.prefs = { lusha_dm: { thresholdMs: 60_000 } };
    const leitura = trava();
    banco.travaLeitura = leitura.promessa;
    const { result } = renderHook(() => useLushaNotifPrefs());

    act(() => result.current[1]((p) => ({ ...p, notifyOnCancel: true })));
    leitura.soltar();

    await waitFor(() => expect(result.current[0].thresholdMs).toBe(60_000));
    expect(result.current[0].notifyOnCancel).toBe(true);
    await waitFor(() => expect(banco.gravacoes).toBe(1));
  });

  it("grava so o que mudou, sem reverter o que outro computador alterou", async () => {
    banco.prefs = { lusha_dm: { hiddenTabOnly: true } };
    const { result } = renderHook(() => useLushaNotifPrefs());
    await waitFor(() => expect(result.current[0].hiddenTabOnly).toBe(true));
    banco.prefs = {
      lusha_dm: { hiddenTabOnly: true, thresholdMs: 60_000 },
    };

    act(() => result.current[1]((p) => ({ ...p, notifyOnCancel: true })));

    await waitFor(() => expect(banco.gravacoes).toBe(1));
    expect(banco.prefs.lusha_dm).toMatchObject({
      thresholdMs: 60_000,
      notifyOnCancel: true,
    });
  });

  it("gravacao que nao atinge nenhuma linha conta como falha", async () => {
    banco.semLinhas = true;
    localStorage.setItem(
      CHAVE_ANTIGA,
      JSON.stringify({ nativeEnabled: false }),
    );
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});

    const { result } = renderHook(() => useLushaNotifPrefs());
    await waitFor(() => expect(aviso).toHaveBeenCalled());
    act(() => result.current[1]((p) => ({ ...p, hiddenTabOnly: true })));

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Preferência não salva" }),
      ),
    );
    expect(localStorage.getItem(CHAVE_ANTIGA)).not.toBeNull();
    aviso.mockRestore();
  });
});
