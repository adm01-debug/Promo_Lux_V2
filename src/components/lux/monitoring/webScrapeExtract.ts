/** Flag que libera a edge web-scrape-extract (cada chamada paga uma extração no Gateway de IA). */
export const FLAG_EXTRACAO_IA = "web_scrape_extract_enabled";

export const SCHEMA_PADRAO = JSON.stringify(
  {
    nome_empresa: "string",
    telefones: ["string"],
    emails: ["string"],
    endereco: "string",
    produtos_ou_servicos: ["string"],
  },
  null,
  2,
);

/** Lê o schema digitado; devolve o objeto ou a mensagem de erro para o usuário. */
export function lerSchema(
  texto: string,
): { schema: Record<string, unknown> } | { erro: string } {
  let valor: unknown;
  try {
    valor = JSON.parse(texto);
  } catch {
    return { erro: "O schema não é um JSON válido." };
  }
  if (
    !valor ||
    typeof valor !== "object" ||
    Array.isArray(valor) ||
    Object.keys(valor).length === 0
  ) {
    return {
      erro: "O schema precisa ser um objeto JSON com ao menos um campo.",
    };
  }
  return { schema: valor as Record<string, unknown> };
}
