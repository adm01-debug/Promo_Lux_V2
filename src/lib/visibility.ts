// Gap A4: visibilidade por registro (privado / time / organização).
// A regra de autorização mora no banco (`public.pode_ver_registro`); aqui ficam
// só rótulos e cores para a UI não duplicar texto em cada tela.
export type VisibilidadeRegistro = "private" | "team" | "org";

export const VISIBILIDADES: VisibilidadeRegistro[] = ["org", "team", "private"];

export const ROTULO_VISIBILIDADE: Record<VisibilidadeRegistro, string> = {
  org: "Organização",
  team: "Meu time",
  private: "Só eu",
};

export const DESCRICAO_VISIBILIDADE: Record<VisibilidadeRegistro, string> = {
  org: "Todos os membros da organização enxergam este registro.",
  team: "Só quem está em um time do dono do registro enxerga.",
  private: "Ninguém além do dono enxerga este registro.",
};

export const COR_VISIBILIDADE: Record<VisibilidadeRegistro, string> = {
  org: "bg-muted-foreground/20 text-muted-foreground border-muted-foreground/30",
  team: "bg-primary/20 text-primary border-primary/30",
  private: "bg-warning/20 text-warning border-warning/30",
};

export function normalizarVisibilidade(valor: unknown): VisibilidadeRegistro {
  return valor === "private" || valor === "team" ? valor : "org";
}
