// Contexto que o `lead-score-ai` manda para o LLM pontuar um contato.
//
// Fica fora da edge function para poder ser testado: os campos aqui vieram
// errados por meses (`name` e `company_name` nao existem em `stakeholders`,
// que tem `full_name` e so o `company_id`), e a IA pontuava um contato sem
// nome e sem empresa.

export interface LinhaDeContato {
  full_name?: unknown;
  role?: unknown;
  seniority?: unknown;
  department?: unknown;
  email?: unknown;
  phone?: unknown;
  linkedin_url?: unknown;
  last_contacted_at?: unknown;
  confidence_score?: unknown;
  [k: string]: unknown;
}

export interface ContextoDeLead {
  stakeholder: {
    nome: string;
    cargo: unknown;
    seniority: unknown;
    departamento: unknown;
    empresa: string;
    tem_email: boolean;
    tem_telefone: boolean;
    tem_linkedin: boolean;
    ultimo_contato: unknown;
    confidence_score: unknown;
  };
  intent_signals_30d: Array<{
    tipo: unknown;
    sinal: unknown;
    forca: unknown;
    detalhes: unknown;
    data: unknown;
  }>;
  deals_ativos: Array<{
    titulo: unknown;
    valor: unknown;
    atualizado_em: unknown;
  }>;
}

export function montarContextoDeLead(entrada: {
  contato: LinhaDeContato;
  nomeDaEmpresa?: string | null;
  sinais?: Array<Record<string, unknown>>;
  deals?: Array<Record<string, unknown>>;
}): ContextoDeLead {
  const { contato, nomeDaEmpresa, sinais = [], deals = [] } = entrada;
  return {
    stakeholder: {
      nome: typeof contato.full_name === "string" ? contato.full_name : "",
      cargo: contato.role ?? null,
      seniority: contato.seniority ?? null,
      departamento: contato.department ?? null,
      empresa: nomeDaEmpresa ?? "",
      tem_email: !!contato.email,
      tem_telefone: !!contato.phone,
      tem_linkedin: !!contato.linkedin_url,
      ultimo_contato: contato.last_contacted_at ?? null,
      confidence_score: contato.confidence_score ?? null,
    },
    intent_signals_30d: sinais.map((i) => ({
      tipo: i.type,
      sinal: i.signal,
      forca: i.strength,
      detalhes: i.details,
      data: i.created_at,
    })),
    deals_ativos: deals.map((d) => ({
      titulo: d.title,
      valor: d.value,
      atualizado_em: d.updated_at,
    })),
  };
}
