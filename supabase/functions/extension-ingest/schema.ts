/**
 * Contrato de entrada do `extension-ingest` (perfil capturado pela extensão).
 *
 * Substitui o `validarPerfil` feito à mão em `normalize.ts`. O comentário de lá
 * dizia que 11 campos não valiam uma biblioteca de schema; o que mudou não foi
 * a quantidade de campos, foi haver UM formato de erro para todos os endpoints
 * — e o endpoint da extensão é o mais exposto dos que leem corpo (qualquer
 * navegador com a extensão instalada chama).
 *
 * O que é preservado do código manual, porque a extensão depende:
 *   - campo em branco ou de tipo errado vira `undefined` (não é erro): o
 *     content script raspa HTML que muda toda semana e manda o que achou;
 *   - texto é truncado em `LIMITES`, nunca recusado por tamanho;
 *   - só `linkedin_url` e `full_name` são obrigatórios;
 *   - URL que não começa com http(s) é erro, e não silêncio — é o campo que
 *     vira link clicável no CRM.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const LIMITES: Record<string, number> = {
  linkedin_url: 2048,
  full_name: 200,
  headline: 400,
  location: 400,
  about: 4000,
  avatar_url: 2048,
  company_name: 300,
  company_linkedin_url: 2048,
  company_website: 2048,
  company_industry: 200,
  company_size: 100,
  captured_at: 64,
};

/** Texto livre: branco, nulo ou tipo errado viram `undefined`; o resto trunca. */
const livre = (campo: string) =>
  z
    .unknown()
    .transform((v) =>
      typeof v === "string" && v.trim()
        ? v.trim().slice(0, LIMITES[campo])
        : undefined,
    );

/** Obrigatório: string com pelo menos `minimo` caracteres depois do trim. */
const obrigatorio = (campo: string, minimo = 1) =>
  z
    .string()
    .trim()
    .min(minimo)
    .transform((v) => v.slice(0, LIMITES[campo]));

const PROTOCOLO = /^https?:\/\//i;

/** URL opcional: ausente é aceito, presente precisa ser http(s). */
const urlOpcional = (campo: string) =>
  livre(campo).refine((v) => v === undefined || PROTOCOLO.test(v), {
    message: "Precisa começar com http:// ou https://.",
  });

export const PerfilLinkedInSchema = z.object({
  linkedin_url: obrigatorio("linkedin_url").refine((v) => PROTOCOLO.test(v), {
    message: "Precisa começar com http:// ou https://.",
  }),
  full_name: obrigatorio("full_name", 2),
  headline: livre("headline"),
  location: livre("location"),
  about: livre("about"),
  avatar_url: urlOpcional("avatar_url"),
  company_name: livre("company_name"),
  company_linkedin_url: urlOpcional("company_linkedin_url"),
  company_website: urlOpcional("company_website"),
  company_industry: livre("company_industry"),
  company_size: livre("company_size"),
  captured_at: livre("captured_at"),
});
