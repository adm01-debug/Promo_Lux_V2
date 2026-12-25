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
    },
  },
);
