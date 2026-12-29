import { arrayMove } from "@dnd-kit/sortable";

/**
 * E102: nova ordem depois de soltar o passo `origem` sobre `destino`. Id
 * desconhecido ou igual devolve a mesma lista, para não mexer no que não mudou.
 */
export function reordenaPassos<T extends { id: string }>(
  passos: T[],
  origem: string,
  destino: string,
): T[] {
  if (origem === destino) return passos;
  const de = passos.findIndex((p) => p.id === origem);
  const para = passos.findIndex((p) => p.id === destino);
  if (de < 0 || para < 0) return passos;
  return arrayMove(passos, de, para);
}
