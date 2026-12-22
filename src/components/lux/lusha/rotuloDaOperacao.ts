/**
 * Rotulos em portugues das operacoes gravadas pelas edge functions. A tabela
 * guarda a chave tecnica (`reveal`, `decision_makers`, ...), que nao diz nada a
 * quem le o painel.
 */
const ROTULO_DA_OPERACAO: Record<string, string> = {
  reveal: "Revelação de contato",
  search_contacts: "Busca de contatos",
  decision_makers: "Decisores (Oráculo)",
  enrich_contact: "Enriquecimento de contato",
  enrich_company: "Enriquecimento de empresa",
  lookalike_contacts: "Contatos semelhantes",
  lookalike_companies: "Empresas semelhantes",
  signals_contacts: "Sinais de contatos",
  signals_companies: "Sinais de empresas",
  website_visits: "Visitas ao site",
};

export function rotuloDaOperacao(operacao: string): string {
  return ROTULO_DA_OPERACAO[operacao] ?? operacao;
}
