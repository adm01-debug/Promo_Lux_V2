// Recursos que a API publica expoe. Fica aqui, e nao em `index.ts`, porque a
// especificacao OpenAPI (`openapi.ts`) monta uma rota por recurso: se a lista
// ficasse duplicada, spec e roteador divergiriam em silencio.
export const ALLOWED_TABLES = ["companies", "deals", "stakeholders"] as const;
export type AllowedTable = (typeof ALLOWED_TABLES)[number];
