/**
 * Etapa 142 (achado G33-2): dias de atraso de um pedido vencido.
 *
 * `list_dsar_requests` corta o valor em zero
 * (`supabase/migrations/20261122250000_dsar_lgpd.sql:417`:
 * `GREATEST(..., 0) AS days_remaining`), e o painel aplicava
 * `Math.abs(r.days_remaining)` supondo valor negativo. Resultado: pedido
 * vencido ha duas semanas aparecia como "Vencido ha 0 dia(s)" -- justo no
 * prazo legal. O atraso e calculado aqui a partir de `due_at`, que ja vem no
 * registro, para nao depender de migration (a alternativa que a etapa 142
 * oferece). O calculo do prazo em si, no banco, nao foi tocado.
 */
export function diasDeAtraso(dueAt: string, agora: Date = new Date()): number {
  const vencimento = new Date(dueAt).getTime();
  if (!Number.isFinite(vencimento)) return 0;
  const dias = Math.ceil((agora.getTime() - vencimento) / 86_400_000);
  return Math.max(0, dias);
}

/**
 * Item 49: converte a lista digitada no painel (vírgula, ponto e vírgula ou
 * quebra de linha) em array para `create_dsar_request`/`export_subject_data`.
 *
 * Devolver `undefined` quando não sobra item é proposital: o banco trata lista
 * nula como "não filtrar" e `[]` como "filtrar por nada". Sem essa distinção, um
 * campo deixado em branco faria o relatório sair incompleto em vez de completo.
 */
export function listaDeTexto(valor: string): string[] | undefined {
  const itens = valor
    .split(/[\n,;]+/)
    .map((v) => v.trim())
    .filter(Boolean);
  return itens.length > 0 ? itens : undefined;
}

/**
 * A-158: nomes em PT-BR para as contagens do recibo de apagamento.
 *
 * O recibo que o banco devolve (`erase_subject_data` → `counts`) fala em nome de
 * tabela. Quem opera o painel não lê nome de tabela, então a tela traduz. Chave
 * nova no recibo cai no próprio nome, sem quebrar nada.
 */
const NOME_DO_ALVO: Record<string, string> = {
  stakeholders: "contato(s)",
  lusha_contacts: "contato(s) do Oráculo",
  email_suppressions: "supressão(ões) de e-mail",
  campaign_recipients: "destinatário(s) de campanha",
  campaign_replies: "resposta(s) de campanha",
  satisfaction_responses: "resposta(s) de pesquisa",
  companies: "cadastro(s) de empresa",
  lusha_dm_search_history: "busca(s) de decisor",
  instagram_scrape_results: "perfil(is) do Instagram",
  web_scrape_results: "página(s) raspada(s)",
  profiles: "perfil de usuário",
};

/**
 * Resume o que o apagamento de fato alterou, para o aviso do painel.
 *
 * Só entra alvo com contagem maior que zero: listar "0 resposta(s)" faria o
 * operador procurar problema onde não há. Sem nenhum alvo tocado o texto diz
 * isso em vez de ficar vazio.
 */
export function resumoDoApagamento(counts: unknown): string {
  if (!counts || typeof counts !== "object")
    return "Nada a apagar nesta organização.";
  const partes = Object.entries(counts as Record<string, unknown>)
    .filter(([, v]) => typeof v === "number" && v > 0)
    .map(([k, v]) => `${v} ${NOME_DO_ALVO[k] ?? k}`);
  if (partes.length === 0) return "Nada a apagar nesta organização.";
  return `Apagado: ${partes.join(", ")}.`;
}
