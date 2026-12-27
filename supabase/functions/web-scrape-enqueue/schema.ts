/**
 * Contrato de entrada do `web-scrape-enqueue`.
 *
 * Mesmos campos, limites e padrões do `BodySchema` que estava em
 * `index.ts:23-37`. O que muda é a resposta da recusa: antes
 * `400 { error: "invalid_body", details: <flatten do zod> }` (`index.ts:82`),
 * formato que varia com a versão do zod e não nomeia o campo de forma estável;
 * agora o 422 do formato único, com `fields` campo a campo.
 *
 * Os `.default()` ficam no schema porque é de lá que o `INSERT` lê
 * (`index.ts:139-145`): `formats` ausente continua virando `["markdown"]`,
 * `wait_for_ms` 0, `max_bytes` 2 MB, `priority` 0. `extract_schema` segue
 * `.optional()` sem padrão — o `null` é aplicado no `INSERT`
 * (`index.ts:140`) —, e `sla_seconds` também, porque omiti-lo aciona a
 * heurística `deriveWebSla` (`index.ts:145`).
 *
 * Mudança de comportamento declarada: nenhuma regra de campo mudou; só o
 * formato da recusa (422 com `fields`, em vez de 400 `invalid_body`).
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const FORMATOS = ["markdown", "html", "links"] as const;

export const MAX_WAIT_FOR_MS = 15000;
export const MIN_MAX_BYTES = 1024;
export const MAX_MAX_BYTES = 10 * 1024 * 1024;
export const PADRAO_MAX_BYTES = 2 * 1024 * 1024;
export const MAX_PRIORITY = 10;
export const MIN_SLA_SECONDS = 10;
export const MAX_SLA_SECONDS = 3600;

export const CorpoScrapeEnqueue = z.object({
  url: z
    .string()
    .url()
    .refine((u) => u.startsWith("http://") || u.startsWith("https://"), {
      message: "URL deve ser http(s)",
    }),
  formats: z.array(z.enum(FORMATOS)).min(1).max(3).default(["markdown"]),
  extract_schema: z.record(z.unknown()).optional(),
  wait_for_ms: z.number().int().min(0).max(MAX_WAIT_FOR_MS).default(0),
  max_bytes: z
    .number()
    .int()
    .min(MIN_MAX_BYTES)
    .max(MAX_MAX_BYTES)
    .default(PADRAO_MAX_BYTES),
  priority: z.number().int().min(0).max(MAX_PRIORITY).default(0),
  // SLA opcional (segundos). Se omitido é derivado por heurística no index.
  sla_seconds: z
    .number()
    .int()
    .min(MIN_SLA_SECONDS)
    .max(MAX_SLA_SECONDS)
    .optional(),
  // Organizacao ativa na tela. Opcional para nao quebrar clientes antigos: sem
  // ela o comportamento anterior e mantido (org default do usuario).
  organization_id: z.string().uuid().optional(),
});

export type CorpoScrapeEnqueue = z.infer<typeof CorpoScrapeEnqueue>;
