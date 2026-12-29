import { registrarDiagnostico } from "@/lib/registrarDiagnostico";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { validarEnvNaInicializacao } from "./lib/validarEnv";
import { reportarErro } from "./lib/reportarErro";
import { instrumentarFetchComTraceparent } from "./lib/tracingBrowser";

// Antes de tudo: configuracao incompleta deve virar mensagem legivel, nao tela branca.
validarEnvNaInicializacao(import.meta.env);

// Item 58: toda chamada de edge function passa a carregar `traceparent`, ligando
// o log do navegador ao da edge. Precisa vir antes do primeiro invoke — o
// client do Supabase usa o `fetch` no momento da chamada, nao na criacao.
instrumentarFetchComTraceparent({ origem: import.meta.env.VITE_SUPABASE_URL ?? "" });

// Global unhandled error handlers. Além do console, o erro vai para a edge
// `error-report` (etapa 291) — sem isso um usuário com tela branca não deixava
// rastro nenhum e o problema só aparecia se ele reclamasse.
window.addEventListener("unhandledrejection", (event) => {
  registrarDiagnostico("[UnhandledRejection]", event.reason);
  reportarErro("unhandledrejection", event.reason);
  event.preventDefault();
});

window.addEventListener("error", (event) => {
  registrarDiagnostico("[GlobalError]", event.error ?? event.message);
  reportarErro("error", event.error ?? event.message);
});

createRoot(document.getElementById("root")!).render(<App />);

// Register service worker — skip in iframes and Lovable preview hosts
const isInIframe = (() => {
  try { return window.self !== window.top; } catch { return true; }
})();
const isPreviewHost =
  window.location.hostname.includes("id-preview--") ||
  window.location.hostname.includes("lovableproject.com");

if (isPreviewHost || isInIframe) {
  navigator.serviceWorker?.getRegistrations().then((regs) =>
    regs.forEach((r) => r.unregister())
  );
} else if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
