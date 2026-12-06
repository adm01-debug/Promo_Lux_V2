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
