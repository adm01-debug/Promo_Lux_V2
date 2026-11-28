import { z } from "https://esm.sh/zod@3.23.8";
import { normalizarCriterios } from "./normalizarCriterios.ts";

export interface CompanyData {
  category?: string;
  type?: string;
  address?: string;
  city?: string;
  email?: string;
  phone?: string;
  website?: string;
  web_site?: string;
  rating?: string | number;
}

export interface IPCHittingCriteria {
  sectors?: string[];
  locations?: string[];
}

/**
 * Pure function to calculate IPC score based on company data and criteria.
 * Returns a score between 0 and 100.
 */
export function calculateIPCScore(
  company: CompanyData,
  criteria?: IPCHittingCriteria | unknown,
): number {
  let score = 0;

  const sector = company.category || company.type;
  const location = company.address || company.city || "";

  // Etapa 093: a tela grava `criteria` como lista de criterios; aqui ele e
  // traduzido para o objeto `{ sectors, locations }` que o calculo usa.
  const normalizado = normalizarCriterios(criteria);

  // 1. Criteria matching (Sectors & Locations)
  if (normalizado) {
    const { sectors, locations } = normalizado;
    if (sector && sectors?.some(s => sector.toLowerCase().includes(s.toLowerCase()))) {
      score += 30;
    }
    if (location && locations?.some(loc => location.toLowerCase().includes(loc.toLowerCase()))) {
      score += 20;
    }
  } else {
    // Default baseline if no config
    score = 50;
  }

  // 2. Data Enrichment signals
  if (company.email) score += 15;
  if (company.phone) score += 10;
  if (company.website || company.web_site) score += 10;
  
  // 3. Social Proof / Reputation
  const rating = typeof company.rating === "string" ? parseFloat(company.rating) : (company.rating || 0);
  if (rating >= 4.5) {
    score += 15;
  } else if (rating >= 4.0) {
    score += 10;
  }

  return Math.min(score, 100);
}
