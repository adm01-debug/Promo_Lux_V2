import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type SetStateAction,
} from "react";
import { useAuth } from "@/contexts/auth-context";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { exigirLinhaGravada } from "@/lib/write-guard";

import { avisarNoConsole } from "@/lib/consoleDeErro";
export type LushaNotifPrefs = {
  nativeEnabled: boolean; // notificação nativa do navegador
  inAppEnabled: boolean; // grava no centro de notificações do app
  hiddenTabOnly: boolean; // só notifica se a aba estiver oculta
  notifyOnFailure: boolean; // notificar em falhas
  notifyOnCancel: boolean; // notificar em cancelamentos
  thresholdMs: number; // duração mínima para considerar "longa"
  repeatUntilFocus: boolean; // renotifica a cada N segundos até o usuário focar
  repeatIntervalMs: number; // intervalo do repeat
};

export const DEFAULT_LUSHA_NOTIF_PREFS: LushaNotifPrefs = {
  nativeEnabled: true,
  inAppEnabled: true,
  hiddenTabOnly: false,
  notifyOnFailure: true,
  notifyOnCancel: false,
  thresholdMs: 15_000,
  repeatUntilFocus: false,
  repeatIntervalMs: 30_000,
};

/** Onde a preferência vivia antes de ir para a conta; lida só para migrar. */
const CHAVE_ANTIGA = "lusha-dm:notif-prefs:v1";

function lerDoNavegador(): Partial<LushaNotifPrefs> | null {
  try {
    const bruto = localStorage.getItem(CHAVE_ANTIGA);
    return bruto ? (JSON.parse(bruto) as Partial<LushaNotifPrefs>) : null;
  } catch {
    return null;
  }
}

/**
 * Lê `profiles.notification_prefs.lusha_dm`, aplica a mudança e grava se
 * preciso, sem tocar nas outras chaves da coluna (tela de Configurações).
 * Conta sem a chave herda o valor antigo do navegador, uma única vez.
 */
async function sincronizar(
  userId: string,
  mudanca: Partial<LushaNotifPrefs>,
): Promise<LushaNotifPrefs> {
  const { data, error } = await supabase
    .from("profiles")
    .select("notification_prefs")
    .eq("id", userId)
    .single();
  if (error) throw error;
  const todas = (data.notification_prefs ?? {}) as Record<string, unknown>;
  const naConta = todas.lusha_dm as Partial<LushaNotifPrefs> | undefined;
  const antiga = naConta ? null : lerDoNavegador();
  // O código antigo gravava o navegador a cada abertura da tela: valor igual ao
  // padrão não é escolha do usuário e não pode ocupar a conta antes da de outro PC.
  const migrar =
    !!antiga &&
    Object.entries(DEFAULT_LUSHA_NOTIF_PREFS).some(
      ([k, v]) => (antiga[k as keyof LushaNotifPrefs] ?? v) !== v,
    );
  const prefs = {
    ...DEFAULT_LUSHA_NOTIF_PREFS,
    ...(naConta ?? antiga),
    ...mudanca,
  };

  if (migrar || Object.keys(mudanca).length > 0) {
    const { data: linhas, error: erroGravacao } = await supabase
      .from("profiles")
      .update({ notification_prefs: { ...todas, lusha_dm: prefs } as never })
      .eq("id", userId)
      .select("id");
    if (erroGravacao) throw erroGravacao;
    exigirLinhaGravada(
      linhas,
      "Suas preferências não foram salvas — verifique suas permissões.",
    );
  }
  if (antiga) localStorage.removeItem(CHAVE_ANTIGA);
  return prefs;
}

// Uma leitura+gravação por vez: fora de ordem, a mais antiga sobrescreveria a nova.
let fila: Promise<unknown> = Promise.resolve();
function naFila<T>(tarefa: () => Promise<T>): Promise<T> {
  const resultado = fila.then(tarefa);
  fila = resultado.catch(() => {});
  return resultado;
}

/**
 * E051 (A-058) — preferências de aviso da busca de decisores guardadas na conta,
 * para acompanharem o usuário em qualquer computador. Mesma forma de `useState`.
 */
export function useLushaNotifPrefs() {
  const userId = useAuth().user?.id;
  const [prefs, setPrefs] = useState(DEFAULT_LUSHA_NOTIF_PREFS);
  const atual = useRef(prefs);
  // O que o usuário mexeu nesta tela vale sobre uma leitura que chegue depois.
  const mexidas = useRef<Partial<LushaNotifPrefs>>({});

  const aplicar = useCallback((proximo: LushaNotifPrefs) => {
    atual.current = proximo;
    setPrefs(proximo);
  }, []);

  useEffect(() => {
    if (!userId) return;
    naFila(() => sincronizar(userId, {}))
      .then((lidas) => aplicar({ ...lidas, ...mexidas.current }))
      .catch((e: { message?: string }) => {
        avisarNoConsole('query', 
          "[oraculo] falha ao ler preferências de aviso:",
          e.message,
        );
        aplicar({
          ...DEFAULT_LUSHA_NOTIF_PREFS,
          ...lerDoNavegador(),
          ...mexidas.current,
        });
      });
  }, [userId, aplicar]);

  const atualizar = useCallback(
    (acao: SetStateAction<LushaNotifPrefs>) => {
      const anterior = atual.current;
      let mudanca: Partial<LushaNotifPrefs>;
      if (typeof acao === "function") {
        const proximo = acao(anterior);
        mudanca = Object.fromEntries(
          Object.entries(proximo).filter(
            ([k, v]) => anterior[k as keyof LushaNotifPrefs] !== v,
          ),
        );
      } else {
        mudanca = acao;
      }
      if (Object.keys(mudanca).length === 0) return;
      Object.assign(mexidas.current, mudanca);
      aplicar({ ...anterior, ...mudanca });
      if (!userId) return;
      naFila(() => sincronizar(userId, mudanca)).catch(
        (e: { message?: string }) => {
          toast({
            title: "Preferência não salva",
            description: e.message,
            variant: "destructive",
          });
        },
      );
    },
    [userId, aplicar],
  );

  return [prefs, atualizar] as const;
}
