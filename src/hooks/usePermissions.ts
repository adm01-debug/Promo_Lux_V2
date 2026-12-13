import { useMemo } from "react";
import { useAuth } from "@/contexts/auth-context";
import { useOrgMembers, useActiveOrganization, useMyOrganizations } from "@/hooks/useOrganizations";
import { useRolePermissions } from "@/hooks/useRolePermissions";
import { can, type Action, type Entity, type AppRole } from "@/lib/permissions";

/** Ação da UI → coluna da matriz no banco. */
const FLAG: Record<Action, "can_view" | "can_create" | "can_update" | "can_delete" | "can_manage"> = {
  view: "can_view",
  create: "can_create",
  edit: "can_update",
  delete: "can_delete",
  manage: "can_manage",
};

/**
 * Returns the current user's role in the active workspace and helper `can(entity, action)`.
 *
 * A permissão vem de `public.role_permissions` (editável pelo admin). Enquanto a
 * matriz carrega, ou se a organização ainda não tem linhas, cai no mapa estático
 * de `src/lib/permissions.ts` — que é exatamente o que a migration semeia, então
 * o resultado é o mesmo; só evita um flicker de UI durante o fetch.
 *
 * Fallback de papel: sem vínculo (ex.: escopo pessoal sem workspace) o usuário é
 * tratado como `admin` do próprio escopo para o app continuar utilizável. A RLS
 * continua sendo a fonte de verdade no backend.
 *
 * `papelConhecido` existe porque esse fallback não pode valer antes de sabermos
 * se o usuário tem ou não uma organização: enquanto `useMyOrganizations` carrega,
 * `activeOrgId` ainda é nulo e o app mostraria itens de administração para quem
 * não é admin, só para escondê-los um instante depois. Desconhecido não é
 * administrador: `papelConhecido` fica falso e a interface não mostra o item até
 * o papel resolver (para admin de verdade ou para o escopo pessoal).
 */
export function usePermissions() {
  const { user } = useAuth();
  const { activeOrgId, activeOrg } = useActiveOrganization();
  const { data: members } = useOrgMembers(activeOrgId);
  const { isPending: orgsPendentes, isError: orgsComErro } = useMyOrganizations();
  const { byKey } = useRolePermissions();

  const papelConhecido = useMemo(() => {
    if (!user?.id) return false;
    // Ainda buscando as organizações do usuário: não sabemos o papel.
    if (orgsPendentes) return false;
    // Se a busca falhou não dá para saber; liberar seria pior que esconder,
    // e o valor se resolve no próximo fetch bem-sucedido.
    if (orgsComErro) return false;
    // Sem organização ativa e com a lista já carregada: escopo pessoal.
    if (!activeOrgId) return true;
    return members !== undefined;
  }, [user?.id, orgsPendentes, orgsComErro, activeOrgId, members]);

  const role: AppRole | null = useMemo(() => {
    if (!user?.id) return null;
    if (!activeOrgId) {
      // Escopo pessoal confirmado (lista de organizações já carregada e vazia).
      // Enquanto desconhecido, não presumimos admin.
      return papelConhecido ? "admin" : null;
    }
    const m = (members ?? []).find((mm) => mm.user_id === user.id);
    return (m?.role as AppRole | undefined) ?? null;
  }, [user, activeOrgId, members, papelConhecido]);

  const isOwner = !!(activeOrg && user?.id && (activeOrg as { organizations?: { owner_id?: string } }).organizations?.owner_id === user.id);

  const canDo = (entity: Entity, action: Action): boolean => {
    if (!role) return false;
    const row = byKey.get(`${entity}|${role}`);
    if (row) return row[FLAG[action]];
    return can(role, entity, action);
  };

  return {
    role,
    papelConhecido,
    isOwner,
    isAdmin: papelConhecido && role === "admin",
    isManager: papelConhecido && (role === "admin" || role === "manager"),
    isSDR: papelConhecido && role === "sdr",
    isViewer: papelConhecido && role === "viewer",
    can: canDo,
  };
}

/** Convenience boolean hook: useCan('companies','delete'). */
export function useCan(entity: Entity, action: Action): boolean {
  return usePermissions().can(entity, action);
}