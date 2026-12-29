import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { db } from "@/integrations/supabase/withOrg";
import type { Database } from "@/integrations/supabase/types";

export type MembershipAuditAction = "added" | "removed" | "role_changed" | "left" | "other";
export type AppRole = Database["public"]["Enums"]["app_role"];

export interface MembershipAuditEntry {
  id: string;
  created_at: string;
  action: MembershipAuditAction;
  actor_id: string | null;
  target_user_id: string | null;
  old_role: AppRole | null;
  new_role: AppRole | null;
  is_self_action: boolean;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  raw_action: "create" | "update" | "delete";
  actor_profile?: { full_name: string | null; avatar_url: string | null } | null;
  target_profile?: { full_name: string | null; avatar_url: string | null } | null;
}

export interface MembershipAuditPage {
  entries: MembershipAuditEntry[];
  hasMore: boolean;
  page: number;
  pageSize: number;
  /** Total de eventos de quadro na organização (contagem exata do servidor). */
  total: number;
}

/**
 * Classify a raw audit row into a domain action.
 *
 * `left` (voluntary leave) is intentionally strict to avoid false positives:
 *   - SQL action must be `delete`
 *   - `old_data` must exist with an explicit `user_id` (cascades that null
 *     out old_data are excluded)
 *   - `actor_id` must be present and equal to `old_data.user_id` (not merely
 *     to a fallback inferred from `new_data`, which is null on delete)
 *
 * Anything else that's a delete falls back to `removed`. This keeps service
 * role / cascade / cross-admin removals from being mislabelled as "saída
 * voluntária".
 */
function classify(
  rawAction: "create" | "update" | "delete",
  actorId: string | null,
  oldData: Record<string, unknown> | null,
  oldRole: AppRole | null,
  newRole: AppRole | null,
): MembershipAuditAction {
  if (rawAction === "create") return "added";
  if (rawAction === "update") return oldRole !== newRole ? "role_changed" : "other";
  // delete
  const oldUserId = (oldData?.user_id ?? null) as string | null;
  const isVoluntary =
    !!actorId &&
    !!oldData &&
    !!oldUserId &&
    actorId === oldUserId;
  return isVoluntary ? "left" : "removed";
}

/**
 * Backward-compatible single-page fetch (used by callers that pass a flat limit).
 */
export function useMembershipAuditLog(orgId: string | null, limit = 25) {
  return useQuery({
    queryKey: ["membership-audit", orgId, limit],
    enabled: !!orgId,
    queryFn: async (): Promise<MembershipAuditEntry[]> => {
      const { data, error } = await db
        .from("audit_logs")
        .select("id, created_at, action, actor_id, old_data, new_data")
        .eq("organization_id", orgId!)
        .eq("table_name", "organization_members")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;

      const rows = data ?? [];
      const entries: MembershipAuditEntry[] = rows.map(r => {
        const oldData = (r.old_data as Record<string, unknown> | null) ?? null;
        const newData = (r.new_data as Record<string, unknown> | null) ?? null;
        const targetUserId = (newData?.user_id ?? oldData?.user_id ?? null) as string | null;
        const oldRole = (oldData?.role ?? null) as AppRole | null;
        const newRole = (newData?.role ?? null) as AppRole | null;

        const rawAction = r.action as "create" | "update" | "delete";
        const action = classify(rawAction, r.actor_id, oldData, oldRole, newRole);
        const oldUserId = (oldData?.user_id ?? null) as string | null;
        const isSelfAction = !!r.actor_id && !!oldUserId && r.actor_id === oldUserId;

        return {
          id: r.id,
          created_at: r.created_at,
          action,
          actor_id: r.actor_id,
          target_user_id: targetUserId,
          old_role: oldRole,
          new_role: newRole,
          is_self_action: isSelfAction,
          old_data: oldData,
          new_data: newData,
          raw_action: rawAction,
        };
      });

      const ids = Array.from(new Set(
        entries.flatMap(e => [e.actor_id, e.target_user_id].filter((x): x is string => !!x))
      ));
      if (ids.length === 0) return entries;

      // Erro ignorado de proposito: enriquecimento de nome/avatar; sem ele a
      // entrada aparece com o id abreviado (fallback logo abaixo).
      const { data: profs } = await db
        .from("profiles")
        .select("id, full_name, avatar_url")
        .in("id", ids);
      const byId = new Map((profs ?? []).map(p => [p.id, p]));

      return entries.map(e => ({
        ...e,
        actor_profile: e.actor_id && byId.get(e.actor_id)
          ? { full_name: byId.get(e.actor_id)!.full_name, avatar_url: byId.get(e.actor_id)!.avatar_url }
          : null,
        target_profile: e.target_user_id && byId.get(e.target_user_id)
          ? { full_name: byId.get(e.target_user_id)!.full_name, avatar_url: byId.get(e.target_user_id)!.avatar_url }
          : null,
      }));
    },
    refetchOnWindowFocus: false,
  });
}

/**
 * Paginated version. Fetches one extra row beyond `pageSize` to detect `hasMore`
 * e pede a contagem exata (`count: "exact"`) no mesmo request, para a tela
 * mostrar "exibindo X de Y". Uses `keepPreviousData` so navigating pages
 * doesn't blank the panel.
 */
export function useMembershipAuditLogPaged(
  orgId: string | null,
  page: number,
  pageSize = 50,
) {
  return useQuery({
    queryKey: ["membership-audit-paged", orgId, page, pageSize],
    enabled: !!orgId,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<MembershipAuditPage> => {
      const from = page * pageSize;
      const to = from + pageSize; // inclusive — fetches pageSize+1 rows for hasMore check
      const { data, error, count } = await db
        .from("audit_logs")
        .select("id, created_at, action, actor_id, old_data, new_data", { count: "exact" })
        .eq("organization_id", orgId!)
        .eq("table_name", "organization_members")
        .order("created_at", { ascending: false })
        .range(from, to);
      if (error) throw error;

      const rows = data ?? [];
      const hasMore = rows.length > pageSize;
      const visible = hasMore ? rows.slice(0, pageSize) : rows;
      // Sem `count` (provedor nao devolveu), cai para o que foi carregado.
      const total = count ?? page * pageSize + visible.length;

      const entries: MembershipAuditEntry[] = visible.map(r => {
        const oldData = (r.old_data as Record<string, unknown> | null) ?? null;
        const newData = (r.new_data as Record<string, unknown> | null) ?? null;
        const targetUserId = (newData?.user_id ?? oldData?.user_id ?? null) as string | null;
        const oldRole = (oldData?.role ?? null) as AppRole | null;
        const newRole = (newData?.role ?? null) as AppRole | null;

        const rawAction = r.action as "create" | "update" | "delete";
        const action = classify(rawAction, r.actor_id, oldData, oldRole, newRole);
        const oldUserId = (oldData?.user_id ?? null) as string | null;
        const isSelfAction = !!r.actor_id && !!oldUserId && r.actor_id === oldUserId;

        return {
          id: r.id,
          created_at: r.created_at,
          action,
          actor_id: r.actor_id,
          target_user_id: targetUserId,
          old_role: oldRole,
          new_role: newRole,
          is_self_action: isSelfAction,
          old_data: oldData,
          new_data: newData,
          raw_action: rawAction,
        };
      });

      const ids = Array.from(new Set(
        entries.flatMap(e => [e.actor_id, e.target_user_id].filter((x): x is string => !!x))
      ));
      let enriched = entries;
      if (ids.length > 0) {
        // Erro ignorado de proposito: enriquecimento de nome/avatar; sem ele a
        // entrada aparece com o id abreviado (fallback logo abaixo).
        const { data: profs } = await db
          .from("profiles")
          .select("id, full_name, avatar_url")
          .in("id", ids);
        const byId = new Map((profs ?? []).map(p => [p.id, p]));
        enriched = entries.map(e => ({
          ...e,
          actor_profile: e.actor_id && byId.get(e.actor_id)
            ? { full_name: byId.get(e.actor_id)!.full_name, avatar_url: byId.get(e.actor_id)!.avatar_url }
            : null,
          target_profile: e.target_user_id && byId.get(e.target_user_id)
            ? { full_name: byId.get(e.target_user_id)!.full_name, avatar_url: byId.get(e.target_user_id)!.avatar_url }
            : null,
        }));
      }

      return { entries: enriched, hasMore, page, pageSize, total };
    },
    refetchOnWindowFocus: false,
  });
}