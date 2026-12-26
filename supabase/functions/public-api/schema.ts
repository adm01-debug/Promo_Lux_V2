/**
 * Contrato de entrada de escrita da API pública (`POST`/`PATCH`).
 *
 * O que existia: `pickWritable` (allowlist de colunas, etapa de segurança) mais
 * `validateCompanyPayload` — e `validateCompanyPayload` só roda para
 * `companies`. Ou seja: `deals` e `stakeholders` não tinham validação de campo
 * nenhuma. Um integrador mandando `{"value":"muito"}` ou
 * `{"company_id":"abc"}` só descobria o erro pela mensagem crua do Postgres,
 * num 400 de gravação.
 *
 * Os tipos vêm das colunas reais (`src/integrations/supabase/types.ts`).
 *
 * Decisões:
 *
 * 1. **Nenhum campo é obrigatório.** Hoje `POST /companies` com `{}` é aceito
 *    pela API; exigir `name` aqui quebraria integrador em produção. O que o
 *    schema cobra é o TIPO do que veio.
 * 2. **Datas ficam como texto.** O Postgres aceita vários formatos em
 *    `timestamptz`/`date`; impor ISO estrito recusaria escrita que hoje grava.
 * 3. `validateCompanyPayload` continua rodando depois do schema: ele cobre
 *    regra de negócio (CNPJ real, e-mail, URL), não tipo.
 * 4. Campo fora da allowlist continua sendo descartado em silêncio por
 *    `pickWritable`, não recusado — era assim antes, e recusar quebraria quem
 *    manda o registro inteiro de volta no PATCH.
 */

import { z } from "https://esm.sh/zod@3.23.8";

const texto = z.string().nullish();
const numero = z.number().finite().nullish();
const uuid = z.string().uuid().nullish();
const lista = z.array(z.string()).nullish();

export const CorpoCompanies = z.object({
  name: z.string().nullish(),
  sector: texto,
  location: texto,
  website: texto,
  phone: texto,
  email: texto,
  /** Texto livre na coluna ("11-50"), não número. */
  employees: texto,
  revenue: numero,
  cnpj: texto,
  linkedin_url: texto,
  instagram_url: texto,
  description: texto,
  logo_url: texto,
  starred: z.boolean().nullish(),
  lat: numero,
  lng: numero,
});

export const CorpoDeals = z.object({
  title: z.string().nullish(),
  description: texto,
  value: numero,
  currency: texto,
  company_id: uuid,
  stakeholder_id: uuid,
  expected_close_date: texto,
  closed_at: texto,
  priority: texto,
  tags: lista,
  position: numero,
  stage_id: uuid,
});

export const CorpoStakeholders = z.object({
  company_id: uuid,
  full_name: z.string().nullish(),
  role: texto,
  department: texto,
  seniority: texto,
  email: texto,
  phone: texto,
  linkedin_url: texto,
  avatar_url: texto,
  tags: lista,
  notes: texto,
  last_contacted_at: texto,
});

export const SCHEMA_POR_TABELA = {
  companies: CorpoCompanies,
  deals: CorpoDeals,
  stakeholders: CorpoStakeholders,
} as const;

/** Assinatura de webhook de evento (`POST /events/subscriptions`). */
export const CorpoAssinaturaDeEvento = z.object({
  url: z
    .string()
    .trim()
    .min(1)
    .max(2048)
    .regex(
      /^https?:\/\/[^\s]+$/i,
      "Informe uma URL http:// ou https:// pública.",
    ),
  table: texto,
  action: texto,
});
