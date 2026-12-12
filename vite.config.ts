import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { mcpPlugin } from "@lovable.dev/mcp-js/stacks/supabase/vite";
import tailwindcss from "@tailwindcss/vite";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    // `true` (não o literal "::") — expõe em 0.0.0.0/:: quando disponível,
    // mas não EXIGE IPv6: um "::" hardcoded falha com EAFNOSUPPORT em
    // qualquer sandbox/container sem stack IPv6 (inclusive o webServer que
    // o playwright.config.ts sobe sozinho para os testes e2e).
    host: true,
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), tailwindcss(), mcpPlugin(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          // `\/(react|react-dom|react-router-dom)\/` — com a barra no fim, senão
          // `node_modules/react-leaflet/` casa com "react" e o mapa inteiro era
          // puxado para o chunk de entrada (51,7 kB gz baixados por todo visitante).
          if (/node_modules\/(react|react-dom|react-router-dom)\//.test(id)) return "vendor-react";
          if (/node_modules\/(@radix-ui\/react-dialog|@radix-ui\/react-popover|@radix-ui\/react-tooltip|@radix-ui\/react-tabs|@radix-ui\/react-select|@radix-ui\/react-dropdown-menu)/.test(id)) return "vendor-ui";
          if (/node_modules\/@tanstack\/react-query/.test(id)) return "vendor-query";
          if (/node_modules\/framer-motion/.test(id)) return "vendor-motion";
          if (/node_modules\/@supabase\/supabase-js/.test(id)) return "vendor-supabase";
          // sem regra própria para leaflet/react-leaflet: o rolldown junta o
          // chunk manual com o do React e pré-carrega no HTML de entrada.
        },
      },
    },
  },
}));
