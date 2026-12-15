/**
 * Conversão etapa a etapa do funil (gap F21).
 *
 * O funil já mostrava o acumulado de cada etapa; o que faltava era a taxa entre
 * uma etapa e a seguinte (enviado→aberto, aberto→respondido…), que é o número
 * que aponta onde o funil vaza.
 */

export interface EtapaFunil {
  name: string;
  value: number;
}

export interface ConversaoEtapa {
  de: string;
  para: string;
  /** Percentual da etapa anterior que chegou nesta; `null` quando a anterior é 0. */
  taxa: number | null;
}

/** Arredonda para 1 casa, evitando `-0`. */
const umaCasa = (valor: number) => {
  const arredondado = Math.round(valor * 10) / 10;
  return Object.is(arredondado, -0) ? 0 : arredondado;
};

export function conversaoPorEtapa(etapas: EtapaFunil[]): ConversaoEtapa[] {
  return etapas.slice(1).map((etapa, indice) => {
    const anterior = etapas[indice];
    return {
      de: anterior.name,
      para: etapa.name,
      taxa: anterior.value > 0 ? umaCasa((etapa.value / anterior.value) * 100) : null,
    };
  });
}

/** Texto pronto para a tela: `—` quando não há etapa anterior com volume. */
export function formatarTaxaEtapa(taxa: number | null): string {
  return taxa === null ? "—" : `${taxa.toLocaleString("pt-BR")}%`;
}
