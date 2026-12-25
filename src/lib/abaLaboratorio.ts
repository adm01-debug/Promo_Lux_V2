/**
 * Abas do console tecnico que so o admin da PLATAFORMA enxerga (E093 / A-103).
 *
 * Sao as ferramentas que derrubam componente de proposito: Chaos, Monte Carlo,
 * Auto-Tuner, Historico QA, Simulador de Falhas e Relatorio de Resiliencia.
 * O admin de uma organizacao opera o dia a dia -- nao precisa de botao para
 * injetar falha em producao.
 */
export const ABAS_DO_LABORATORIO = [
  'resilience',
  'resilience-report',
  'retry-tuner',
  'chaos',
  'monte-carlo',
  'qa-history',
] as const;

export type AbaDoLaboratorio = (typeof ABAS_DO_LABORATORIO)[number];

export function ehAbaDoLaboratorio(aba: string): aba is AbaDoLaboratorio {
  return (ABAS_DO_LABORATORIO as readonly string[]).includes(aba);
}

/**
 * O admin da plataforma e o dono do escopo pessoal: sem organizacao ativa e
 * com papel ja resolvido. Antes de o papel resolver, ninguem e admin.
 */
export function ehAdminDaPlataforma(entrada: {
  papelConhecido: boolean;
  papel: string | null;
  organizacaoAtiva: string | null;
}): boolean {
  return (
    entrada.papelConhecido &&
    !entrada.organizacaoAtiva &&
    entrada.papel === 'admin'
  );
}
