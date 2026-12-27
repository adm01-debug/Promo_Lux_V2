/**
 * Contrato de entrada do `web-scrape-discover`.
 *
 * Mesmos campos, limites e padrões do `BodySchema` que estava em
 * `index.ts:35-48`. O que muda é a resposta da recusa: antes
 * `400 { error: "invalid_body", details: <flatten do zod> }` (`index.ts:86-90`),
 * formato que varia com a versão do zod e não nomeia o campo de forma estável;
 * agora o 422 do formato único, com `fields` campo a campo.
 *
 * O `.strict()` é mantido de propósito. Este endpoint já recusava campo
 * desconhecido (`index.ts:48`), e ele é o único do motor de scraping
 * alcançável por terceiro (`config.toml:305-306`, `verify_jwt = false`):
 * afrouxar agora seria regressão de validação, não unificação de formato. Na
 * camada isso vira `campo_desconhecido`, que já faz parte do vocabulário de
 * `fields` (`docs/contrato-de-entrada.md`).
 *
 * Mudança de comportamento declarada: nenhuma regra de campo mudou; só o
 * formato da recusa (422 com `fields`, em vez de 400 `invalid_body`).
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const MAX_PAGINAS = 8;
export const PADRAO_MAX_PAGINAS = 4;

export const CorpoScrapeDiscover = z
  .object({
    url: z
      .string()
      .url()
      .refine((u) => u.startsWith("http://") || u.startsWith("https://"), {
        message: "URL deve ser http(s)",
      }),
    max_paginas: z
      .number()
      .int()
      .min(1)
      .max(MAX_PAGINAS)
      .default(PADRAO_MAX_PAGINAS),
    organization_id: z.string().uuid().optional(),
    // Simula sem enfileirar: devolve o que seria raspado.
    dry_run: z.boolean().default(false),
  })
  .strict();

export type CorpoScrapeDiscover = z.infer<typeof CorpoScrapeDiscover>;
