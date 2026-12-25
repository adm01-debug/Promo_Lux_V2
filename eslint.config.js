import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  // supabase/functions/mcp/index.ts é gerado pelo @lovable.dev/mcp-js a partir de src/lib/mcp (banner "do not edit").
  { ignores: ["dist", "supabase/functions/mcp/index.ts"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],
      "@typescript-eslint/no-unused-vars": "off",
      // Regras do compilador do react-hooks (v7) saneadas por completo: os ~87
      // pontos preexistentes foram corrigidos, entao voltam a valer como erro.
      "react-hooks/set-state-in-effect": "error",
      "react-hooks/static-components": "error",
      "react-hooks/purity": "error",
      "react-hooks/preserve-manual-memoization": "error",
      "react-hooks/refs": "error",
      "react-hooks/immutability": "error",
      // Os 6 pontos preexistentes de exhaustive-deps foram corrigidos; volta a
      // valer como erro para travar regressao (dependencia de efeito/estado
      // esquecida nao pode mais passar em CI como warning).
      "react-hooks/exhaustive-deps": "error",
      // E146 (A-098): a paleta crua nao acompanha as 6 peles nem o tema claro,
      // e entrou sem barreira em 492 usos. Verde, amarelo, vermelho e azul
      // passam a vir de success/warning/destructive/info. Excecoes: o logo do
      // Google (cores da marca) e o confete dourado (cor literal por desenho).
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "Literal[value=/(?:^|\\s)(?:bg|text|border|ring|from|to|via|fill|stroke|divide|outline|decoration|shadow|accent|caret)-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc)-\\d{2,3}/]",
          message:
            "Paleta crua do Tailwind: use success, warning, destructive, info, primary ou muted-foreground (E146).",
        },
        {
          selector: "Literal[value=/#[0-9a-fA-F]{6}\\b/]",
          message:
            "Cor hexadecimal escrita a mao nao acompanha o tema: use hsl(var(--token)) ou as cores de categoria (E146).",
        },
        {
          selector: "Literal[value=/hsl\\(\\s*\\d/]",
          message:
            "hsl() literal nao acompanha o tema: use hsl(var(--token)) (E146).",
        },
        {
          selector: "Literal[value=/(?:^|\\s)text-muted-foreground\\/\\d+/]",
          message:
            "Texto suave com opacidade fica abaixo de 3:1 de contraste: use text-muted-foreground (E146).",
        },
      ],
    },
  },
  // As excecoes ficam restritas ao arquivo, para nao abrir a porta no resto da base.
  {
    files: [
      // Cores oficiais da marca Google (nao se trocam por token).
      "src/components/lux/auth/GoogleLoginButton.tsx",
      // Confete dourado: a cor literal e o desenho.
      "src/components/lux/auth/GoldConfetti.tsx",
      // Strings de canvas/HTML que ficam fora do CSS do app (PDF, popup do
      // Leaflet, relatorio exportado, iframe de BI): nao alcancam o tema.
      "src/lib/graficosParaPDF.ts",
      "src/lib/exportAnalyticsPDF.ts",
      "src/lib/exportRLSReport.ts",
      "src/lib/bi-embed.ts",
      "src/components/lux/map/popupEmpresa.ts",
      "src/components/lux/map/MarkerClusterLayer.tsx",
      // O <input type="color"> so aceita #rrggbb: o hex e o formato do controle,
      // nao uma cor escrita a mao.
      "src/components/lux/deals/StagesManagerDialog.tsx",
      // Dublês de teste: o valor mockado nunca vai para a tela.
      "src/components/lux/__tests__/DashboardView.test.tsx",
      "src/components/lux/__tests__/DealsView.currency.test.tsx",
    ],
    rules: { "no-restricted-syntax": "off" },
  },
);
