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
        resolve: {
          alias: [
            { find: "@", replacement: path.resolve(__dirname, "./src") },
            // A-133: 11 arquivos de teste das edge functions foram escritos
            // para `deno test` e importam as asserções por URL. Em vez de
            // reescrever 93 testes (ou deixá-los só na rotina diária, que vinha
            // sendo cancelada), a URL aponta para uma ponte sobre o `expect` do
            // vitest. Ver `_shared/__tests__/_shims/deno-asserts.ts`.
            {
              // `jsr:@std/assert@1` é a forma nova da mesma biblioteca.
              find: /^jsr:@std\/assert(@[\d.]+)?$/,
              replacement: path.resolve(
                __dirname,
                "./supabase/functions/_shared/__tests__/_shims/deno-asserts.ts",
              ),
            },
            {
              find: /^https:\/\/deno\.land\/std@[\d.]+\/assert\/mod\.ts$/,
              replacement: path.resolve(
                __dirname,
                "./supabase/functions/_shared/__tests__/_shims/deno-asserts.ts",
              ),
            },
            // As edge functions importam zod por URL (Deno não tem
            // node_modules). O vitest não baixa URL, então o mesmo major
            // instalado aqui (`zod/v3`, subpath de compatibilidade do zod 4)
            // entra no lugar — é o que permite testar o schema de cada
            // endpoint sem duplicá-lo.
            {
              find: /^https:\/\/esm\.sh\/zod@3(\.[\d.]+)?$/,
              replacement: "zod/v3",
            },
            // Os testes que executam o `index.ts` (`_shims/edge.ts`) trocam o
            // banco e o `serve` por falsos. Vale para qualquer versão fixada.
            {
              find: /^(npm:|https:\/\/esm\.sh\/)@supabase\/supabase-js(@[\d.]+)?$/,
              replacement: path.resolve(
                __dirname,
                "./supabase/functions/_shared/__tests__/_shims/supabase-js-falso.ts",
              ),
            },
            {
              find: /^https:\/\/deno\.land\/std@[\d.]+\/http\/server\.ts$/,
              replacement: path.resolve(
                __dirname,
                "./supabase/functions/_shared/__tests__/_shims/deno-serve.ts",
              ),
            },
            // E503: dois módulos de edge usam especificadores que o Deno
            // resolve e o Node/vitest não (o runtime de tipos do Supabase e o
            // pacote `web-push`). Em teste eles entram pelos shims — o código
            // de produção não muda.
            {
              find: /^jsr:@supabase\/functions-js\/edge-runtime\.d\.ts$/,
              replacement: path.resolve(
                __dirname,
                "./supabase/functions/_shared/__tests__/_shims/edge-runtime.ts",
              ),
            },
            {
              find: /^npm:web-push(@[\d.]+)?$/,
              replacement: path.resolve(
                __dirname,
                "./supabase/functions/_shared/__tests__/_shims/web-push-falso.ts",
              ),
            },
          ],
        },
        test: {
          name: "edge",
          setupFiles: [
            "./supabase/functions/_shared/__tests__/_shims/deno-global.ts",
          ],
          environment: "node",
          globals: true,
          include: ["supabase/functions/**/__tests__/**/*.test.ts"],
          // Testes Deno-nativos (Deno.test + imports https://deno.land/...)
          // não são executáveis pelo vitest/Node — devem rodar via
          // `supabase--test_edge_functions` (deno test). Excluir aqui evita
          // suites em vermelho no CI de unidade sem esconder os testes.
          // A-133: a lista de exclusão sumiu. Os testes `Deno.test` agora
          // rodam no vitest pela ponte em `__tests__/_shims/` (asserções por
          // URL e `Deno` global). Fica de fora só o que depende de function
          // publicada (`rls-tests/index.test.ts` bate numa URL real) — e esse
          // nem entra no `include`, porque não vive em `__tests__/`.
          exclude: ["**/_shims/**"],
        },
      },
    ],
  },
});
