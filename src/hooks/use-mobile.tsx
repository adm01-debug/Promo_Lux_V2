import * as React from "react";

const MOBILE_BREAKPOINT = 768;

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

function getSnapshot() {
  return window.innerWidth < MOBILE_BREAKPOINT;
}

export function useIsMobile() {
  // A largura da janela e uma fonte externa: ler pelo useSyncExternalStore
  // evita estado espelhado e o primeiro render sempre traz o valor real.
  return React.useSyncExternalStore(subscribe, getSnapshot, () => false);
}
