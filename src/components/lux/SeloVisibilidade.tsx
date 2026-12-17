import { Lock, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  COR_VISIBILIDADE,
  DESCRICAO_VISIBILIDADE,
  ROTULO_VISIBILIDADE,
  normalizarVisibilidade,
} from "@/lib/visibility";

/**
 * Gap A4: selo de visibilidade restrita de um registro (empresa, campanha).
 *
 * Só aparece quando o registro NÃO é da organização inteira: `org` é o padrão
 * de toda linha (`companies.visibility`/`campaigns.visibility` são NOT NULL
 * DEFAULT 'org') e um selo em todas elas seria ruído sem informação. Quem
 * precisa saber é o vendedor que olha a lista e não entende por que um colega
 * não enxerga o mesmo registro.
 *
 * A autorização continua no banco (`public.pode_ver_registro`, usada nas
 * políticas de SELECT); aqui é só exibição.
 */
export const SeloVisibilidade = ({
  visibility,
}: {
  visibility?: string | null;
}) => {
  const v = normalizarVisibilidade(visibility);
  if (v === "org") return null;
  return (
    <Badge
      variant="outline"
      className={`text-[10px] gap-1 ${COR_VISIBILIDADE[v]}`}
      title={DESCRICAO_VISIBILIDADE[v]}
    >
      {v === "private" ? (
        <Lock className="h-2.5 w-2.5" aria-hidden="true" />
      ) : (
        <Users className="h-2.5 w-2.5" aria-hidden="true" />
      )}
      {ROTULO_VISIBILIDADE[v]}
    </Badge>
  );
};
