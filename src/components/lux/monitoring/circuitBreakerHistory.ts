import type { CircuitBreakerSnapshot } from "@/hooks/useCircuitBreakerAlerts";

export interface ResumoDoDisjuntor {
  servico: string;
  amostras: number;
  /** Fração (0–1) das amostras em que o disjuntor estava aberto ou meio-aberto. */
  fracaoDegradado: number;
  /** Vezes em que passou de fechado para aberto no período. */
  aberturas: number;
  maxFalhas: number;
  ultimoEstado: string;
  ultimaCaptura: string;
}

export interface PontoDeFalhas {
  instante: number;
  [servico: string]: number;
}

/** Ordena os snapshots do mais antigo para o mais recente. */
function emOrdemCronologica(snapshots: CircuitBreakerSnapshot[]) {
  return [...snapshots].sort(
    (a, b) =>
      new Date(a.captured_at).getTime() - new Date(b.captured_at).getTime(),
  );
}

/** Resume o histórico por serviço: tempo degradado, aberturas e pico de falhas. */
export function resumirPorServico(
  snapshots: CircuitBreakerSnapshot[],
): ResumoDoDisjuntor[] {
  const porServico = new Map<string, CircuitBreakerSnapshot[]>();
  for (const s of emOrdemCronologica(snapshots)) {
    const lista = porServico.get(s.service_name) ?? [];
    lista.push(s);
    porServico.set(s.service_name, lista);
  }
  const resumos: ResumoDoDisjuntor[] = [];
  for (const [servico, lista] of porServico) {
    let degradadas = 0;
    let aberturas = 0;
    let maxFalhas = 0;
    let anterior: string | null = null;
    for (const s of lista) {
      if (s.state !== "closed") degradadas += 1;
      if (s.state === "open" && anterior !== null && anterior === "closed")
        aberturas += 1;
      maxFalhas = Math.max(maxFalhas, s.failure_count);
      anterior = s.state;
    }
    const ultimo = lista[lista.length - 1];
    resumos.push({
      servico,
      amostras: lista.length,
      fracaoDegradado: degradadas / lista.length,
      aberturas,
      maxFalhas,
      ultimoEstado: ultimo.state,
      ultimaCaptura: ultimo.captured_at,
    });
  }
  return resumos.sort(
    (a, b) =>
      b.fracaoDegradado - a.fracaoDegradado ||
      a.servico.localeCompare(b.servico),
  );
}

/** Série de contagem de falhas por instante de captura, uma coluna por serviço. */
export function serieDeFalhas(
  snapshots: CircuitBreakerSnapshot[],
): PontoDeFalhas[] {
  const porInstante = new Map<number, PontoDeFalhas>();
  for (const s of emOrdemCronologica(snapshots)) {
    // Capturas do mesmo ciclo do cron caem no mesmo minuto.
    const instante =
      Math.floor(new Date(s.captured_at).getTime() / 60_000) * 60_000;
    const ponto = porInstante.get(instante) ?? { instante };
    ponto[s.service_name] = s.failure_count;
    porInstante.set(instante, ponto);
  }
  return [...porInstante.values()];
}

/** Janela realmente coberta pelos dados (o limite de linhas pode cortar o início). */
export function periodoCoberto(snapshots: CircuitBreakerSnapshot[]) {
  if (snapshots.length === 0) return null;
  const ordenados = emOrdemCronologica(snapshots);
  return {
    de: ordenados[0].captured_at,
    ate: ordenados[ordenados.length - 1].captured_at,
  };
}
