import { useEffect, useCallback } from "react";
import { View } from "@/hooks/useNavigationHistory";
import { SHORTCUT_VIEWS } from "@/components/lux/layout/nav-items";


interface UseKeyboardShortcutsOptions {
  onNavigate: (view: View) => void;
  onToggleSidebar: () => void;
  onBack?: () => void;
  /** O23-atalho-avancar: Alt+→ avança no histórico, como o botão Avançar promete. */
  onForward?: () => void;
  canGoForward?: boolean;
}

export function useKeyboardShortcuts({
  onNavigate,
  onToggleSidebar,
  onBack,
  onForward,
  canGoForward = false,
}: UseKeyboardShortcutsOptions) {
  const handler = useCallback(
    (e: KeyboardEvent) => {
      // Don't trigger shortcuts if user is typing in an input
      const target = e.target as HTMLElement;
      const isInput = target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable;

      // `e.key` com Alt pressionado depende do layout: no macOS, Option+D vira
      // "∂" e Option+1 vira "¡", entao `e.key` nunca bate com a letra/digito.
      // `e.code` (KeyD, Digit1) e independente de layout e de AltGr.
      const letra = e.code.startsWith("Key") ? e.code.slice(3).toLowerCase() : "";
      const digito = e.code.startsWith("Digit") ? e.code.slice(5) : e.key;

      // Ctrl/Cmd + B → toggle sidebar (always allow)
      if ((e.ctrlKey || e.metaKey) && letra === "b") {
        e.preventDefault();
        onToggleSidebar();
        return;
      }

      if (isInput) return;

      // Escape → go back
      if (e.key === "Escape" && onBack) {
        // Only if not in a modal or menu (those handle Esc themselves)
        const hasOverlay = document.querySelector('[role="dialog"], [role="menu"], [data-radix-popper-content-wrapper]');
        
        if (!hasOverlay) {
          e.preventDefault();
          onBack();
          return;
        }
      }

      // Alt + → → avançar no histórico (o botão Avançar anuncia este atalho)
      if (e.altKey && e.code === "ArrowRight" && canGoForward && onForward) {
        e.preventDefault();
        onForward();
        return;
      }

      // Alt + D → dashboard
      if (e.altKey && letra === "d") {
        e.preventDefault();
        onNavigate("dashboard");
        return;
      }

      // Alt + 1-9 → navigate to view
      // Alt + , abre configuracoes (saiu do Alt+9, que agora abre o mapa)
      if (e.altKey && e.code === "Comma") {
        e.preventDefault();
        onNavigate("settings");
        return;
      }

      if (e.altKey && digito >= "1" && digito <= "9") {
        const idx = parseInt(digito, 10) - 1;
        if (idx < SHORTCUT_VIEWS.length) {
          e.preventDefault();
          onNavigate(SHORTCUT_VIEWS[idx]);
        }
      }
    },
    [onNavigate, onToggleSidebar, onBack, onForward, canGoForward]
  );

  useEffect(() => {
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handler]);
}
