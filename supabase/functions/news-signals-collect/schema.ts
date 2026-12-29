/**
 * Contrato de entrada do `news-signals-collect`.
 *
 * Antes não havia schema: o corpo era só uma anotação de tipo
 * (`{ company_id?: string; organization_id?: string; limite?: number }`,
 * antigo `index.ts:204`) e nada conferia os valores. Campo com tipo errado
 * virava outra coisa em silêncio — `company_id: 123` caía no
 * `body.company_id?.trim()` (`index.ts:230`) e derrubava a função com 500,
 * porque número não tem `.trim()`.
 *
 * Os dois modos continuam: usuário manda `{ company_id }` e o cron manda
 * `{}` (na prática `{ trigger, at, limite }`, ver a migration
 * `20261214182000_news_signals_d5.sql`). Por isso **todos** os campos são
 * opcionais, corpo vazio continua válido (`corpoVazioComoObjeto`) e o objeto
 * NÃO é estrito — `trigger` e `at` do cron precisam passar.
 *
 * `limite` continua sendo grampeado em `index.ts` (1..10, padrão 3): o teto é
 * de quem usa, não do contrato.
 *
 * Mudança de comportamento declarada: `company_id: ""` (ou só espaços) agora é
 * 422 `valor_vazio`. Antes era 400 `{"error":"company_id obrigatório"}` no modo
 * usuário (`index.ts:231`) e, no modo cron, o filtro por empresa era ignorado
 * sem aviso (`index.ts:273`).
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const CorpoColetaDeNoticias = z.object({
  company_id: z.string().trim().min(1).optional(),
  organization_id: z.string().trim().min(1).optional(),
  limite: z.number().optional(),
});

export type CorpoColetaDeNoticias = z.infer<typeof CorpoColetaDeNoticias>;
