// Interpolacao das variaveis de modelo de e-mail (achado GAPS C9, auditoria de
// 2026-11-28). A tela de modelos (`src/hooks/useEmailTemplates.ts`,
// TEMPLATE_VARIABLES) oferece `{{empresa}}`, `{{contato}}`, `{{cargo}}`,
// `{{cidade}}`, `{{segmento}}` e `{{remetente}}`; o campaign-dispatch so
// trocava `{{nome}}` e `{{email}}`, entao as demais chegavam LITERAIS ao
// prospect. A logica saiu do index.ts para poder ser testada pelo vitest
// (o `index.ts` das edges fica fora da suite, por convencao do projeto).

/** Dados do destinatario que a interpolacao pode usar. */
export interface DadosModelo {
  /** Nome completo do destinatario (`campaign_recipients.full_name`). */
  full_name: string | null;
  /** E-mail do destinatario. */
  email: string;
  /** Nome da empresa (`companies.name`). */
  empresa: string | null;
  /** Setor da empresa (`companies.sector`) — e o "segmento" do prospect. */
  segmento: string | null;
  /** Cidade/procedencia da empresa (`companies.location`). */
  cidade: string | null;
  /** Cargo do contato (`stakeholders.role`). */
  cargo: string | null;
  /** Remetente da conta de e-mail conectada (nome ou endereco). */
  remetente: string | null;
}

function limpo(valor: string | null | undefined): string {
  return (valor ?? "").trim();
}

/**
 * Troca as variaveis `{{...}}` pelos dados do destinatario, sem diferenciar
 * maiuscula/minuscula nem espacos. Variavel desconhecida fica intacta (nao
 * apaga o texto do modelo), e variavel sem dado vira string vazia para nao
 * entregar `{{empresa}}` ao prospect.
 *
 * `{{nome}}` continua sendo o primeiro nome — `{{contato}}` e o nome completo.
 */
export function personalizarModelo(texto: string, d: DadosModelo): string {
  const primeiroNome = limpo(d.full_name).split(" ")[0] || "";
  const valores: Record<string, string> = {
    nome: primeiroNome,
    contato: limpo(d.full_name),
    email: d.email,
    empresa: limpo(d.empresa),
    segmento: limpo(d.segmento),
    cidade: limpo(d.cidade),
    cargo: limpo(d.cargo),
    remetente: limpo(d.remetente),
  };
  return texto.replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi, (inteiro, chave: string) => {
    const nome = chave.toLowerCase();
    return Object.prototype.hasOwnProperty.call(valores, nome) ? valores[nome] : inteiro;
  });
}
