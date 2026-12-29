// Normalizacao do perfil LinkedIn capturado pela extensao do Chrome (gap G10).
//
// A extensao roda em paginas que mudam de HTML com frequencia; toda a regra de
// aceitacao/limpeza fica aqui, em codigo testavel, e nao no content script.
//
// A validacao do corpo mora em `schema.ts` (zod), para a extensao receber o
// mesmo formato de erro 422 dos demais endpoints; aqui fica so a normalizacao.

import { normalizeDomain } from "../_shared/company-domain.ts";
import { publicIdFromLinkedInUrl } from "../_shared/linkedin-url.ts";

export interface PerfilLinkedIn {
  linkedin_url: string;
  full_name: string;
  headline?: string;
  location?: string;
  about?: string;
  avatar_url?: string;
  company_name?: string;
  company_linkedin_url?: string;
  company_website?: string;
  company_industry?: string;
  company_size?: string;
  captured_at?: string;
}

export interface PerfilNormalizado {
  /** caminho canonico /in/<public-id> quando a URL do LinkedIn e valida */
  linkedinUrl: string;
  publicId: string;
  nome: string;
  cargo: string | null;
  localizacao: string | null;
  sobre: string | null;
  avatarUrl: string | null;
  empresaNome: string | null;
  empresaLinkedinUrl: string | null;
  empresaDominio: string | null;
  empresaSetor: string | null;
  empresaPorte: string | null;
}

/**
 * Reduz a URL do LinkedIn ao formato canonico, descartando query string,
 * idioma (`/in/fulano/en`) e barra final. URL fora do padrao volta como veio.
 */
export function canonizarLinkedinUrl(url: string): string {
  const limpa = url.split("?")[0].split("#")[0].replace(/\/+$/, "");
  const m = limpa.match(
    /^https?:\/\/([a-z]{2,3}\.)?linkedin\.com\/(in|company)\/([^/]+)/i,
  );
  if (!m) return limpa;
  return `https://www.linkedin.com/${m[2].toLowerCase()}/${m[3]}`;
}

function vazioParaNulo(valor: string | undefined | null): string | null {
  const t = (valor ?? "").trim();
  return t ? t : null;
}

/** Aplica as regras de negocio sobre o payload bruto ja validado. */
export function normalizarPerfil(perfil: PerfilLinkedIn): PerfilNormalizado {
  const linkedinUrl = canonizarLinkedinUrl(perfil.linkedin_url);
  const empresaDominio = perfil.company_website
    ? normalizeDomain(perfil.company_website) || null
    : null;
  return {
    linkedinUrl,
    publicId: publicIdFromLinkedInUrl(linkedinUrl),
    nome: perfil.full_name.replace(/\s+/g, " ").trim(),
    cargo: vazioParaNulo(perfil.headline),
    localizacao: vazioParaNulo(perfil.location),
    sobre: vazioParaNulo(perfil.about),
    avatarUrl: vazioParaNulo(perfil.avatar_url),
    empresaNome: vazioParaNulo(perfil.company_name),
    empresaLinkedinUrl: perfil.company_linkedin_url
      ? canonizarLinkedinUrl(perfil.company_linkedin_url)
      : null,
    empresaDominio,
    empresaSetor: vazioParaNulo(perfil.company_industry),
    empresaPorte: vazioParaNulo(perfil.company_size),
  };
}

/**
 * Deduz senioridade do cargo. Cargo e texto livre no LinkedIn, entao a regra e
 * por palavra-chave, do mais alto para o mais baixo -- "Head of Sales" nao pode
 * virar "individual" so porque contem "sales".
 */
export function inferirSenioridade(cargo: string | null): string | null {
  if (!cargo) return null;
  const c = cargo.toLowerCase();
  if (
    /\b(ceo|cto|ciso|coo|cfo|cmo|founder|co-?founder|owner|socio|s[oó]cio|president|presidente)\b/.test(
      c,
    )
  )
    return "c-level";
  if (/\b(vp|vice[- ]president|diretor|director|head of)\b/.test(c))
    return "director";
  if (/\b(gerente|manager|coordenador|coordinator|supervisor|lead)\b/.test(c))
    return "manager";
  if (
    /\b(analista|analyst|especialista|specialist|consultor|consultant)\b/.test(
      c,
    )
  )
    return "individual";
  return null;
}
