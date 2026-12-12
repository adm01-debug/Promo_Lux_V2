import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react-swc";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  test: {
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html", "lcov"],
      // Etapa 283 do docs/qa/04-PLANO.md (achado G2-2). O limite declarado era
      // 70% em tudo e NUNCA era cobrado: o CI rodava `npm run test` (sem
      // --coverage). Medido em 2026-12-02 na main: statements 57.45%,
      // branches 47.27%, functions 48%, lines 60.43% — ligar 70% deixaria o
      // portao vermelho no primeiro push. Entao o limite virou catraca no piso
      // medido (com ~2 pontos de folga para variacao entre Node 20/22), igual
      // ao que scripts/ci/lint-ratchet.mjs faz com o lint: hoje passa, e
      // qualquer PR que derrube a cobertura reprova. Subir estes numeros e
      // decisao do dono, aos poucos.
      thresholds: {
        lines: 58,
        functions: 45,
        branches: 45,
        statements: 55,
      },
      exclude: [
        "node_modules/**",
        "src/test/**",
        "**/*.test.ts",
        "**/*.test.tsx",
        "src/integrations/supabase/types.ts",
        "src/integrations/supabase/client.ts",
        // Entry points das edge functions (Deno) são orquestração de IO
        // (fetch/DB/auth) — a convenção deste projeto é testar só a lógica
        // pura extraída para _shared/** (que os testes "edge" cobrem).
        // Contá-los no threshold de cobertura de unidade mede a métrica
        // errada: index.ts nunca teve, nem deveria ter, teste unitário.
        "supabase/functions/*/index.ts",
        "supabase/functions/_shared/__tests__/**",
      ],
    },
    projects: [
      {
        plugins: [react()],
        resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
        test: {
          name: "app",
          environment: "jsdom",
          globals: true,
          setupFiles: ["./src/test/setup.ts"],
          include: ["src/**/*.{test,spec}.{ts,tsx}", "src/**/*.test-d.ts"],
        },
      },
      {
        resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
        test: {
          name: "edge",
          environment: "node",
          globals: true,
          include: ["supabase/functions/**/__tests__/**/*.test.ts"],
          // Testes Deno-nativos (Deno.test + imports https://deno.land/...)
          // não são executáveis pelo vitest/Node — devem rodar via
          // `supabase--test_edge_functions` (deno test). Excluir aqui evita
          // suites em vermelho no CI de unidade sem esconder os testes.
          exclude: [
            "**/gmaps-mapper.test.ts",
            "**/places-fallback.test.ts",
            "**/places-usage.test.ts",
            "**/companies-upsert.test.ts",
            "**/hiker-normalize.test.ts",
            "**/hiker-normalize-extra.test.ts",
            "**/instagram-config-hash.test.ts",
            "**/scim-core.test.ts",
            "**/scrape-results-save.test.ts",
            "**/selecao-de-orfaos.test.ts",
            "**/notification-preferences.test.ts",
          ],
        },
      },
    ],
  },
});
