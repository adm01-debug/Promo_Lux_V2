import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/auth-context";
import type { Database } from "@/integrations/supabase/types";
import { exigirLinhaGravada } from "@/lib/write-guard";

export type AppRole = Database["public"]["Enums"]["app_role"];
export interface OrgMembership {
  organization_id: string;
  role: AppRole;
  organizations: { id: string; name: string; slug: string; owner_id: string };
}
export interface Member {
  id: string;
  user_id: string;
  role: AppRole;
  created_at: string;
  /** false = desprovisionado pelo IdP (SCIM). Desde 20261214160000 nao passa em is_org_member/has_org_role. */
  scim_active?: boolean | null;
  profile?: { full_name: string | null; avatar_url: string | null } | null;
}
export interface Invite {
  id: string;
  token: string;
  role: AppRole;
  /** A-005: para quem o convite foi emitido. Nulo = convite de legado, que nao e mais aceito. */
  email: string | null;
  created_by: string;
  expires_at: string;
  revoked: boolean;
  accepted_at: string | null;
  created_at: string;
  accepted_by: string | null;
  accepted_by_profile?: { full_name: string | null; avatar_url: string | null } | null;
  created_by_profile?: { full_name: string | null; avatar_url: string | null } | null;
}

export function useMyOrganizations() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["my-organizations", user?.id],
    enabled: !!user?.id,
    queryFn: async (): Promise<OrgMembership[]> => {
      const { data, error } = await supabase
        .from("organization_members")
        .select("organization_id, role, organizations!inner(id, name, slug, owner_id)")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as OrgMembership[];
    },
  });
}

// useActiveOrganization foi movido para src/contexts/active-org-context.ts —
// era estado local por instância (cada componente com sua própria cópia de
// activeId, dessincronizando entre eles); agora é um Context com fonte
// única de verdade + sync entre abas via evento `storage` (Provider em
// src/contexts/ActiveOrgContext.tsx).
export { useActiveOrganization } from "@/contexts/active-org-context";

export function useOrgMembers(orgId: string | null) {
  return useQuery({
    queryKey: ["org-members", orgId],
    enabled: !!orgId,
    // Mesmo motivo de useRolePermissions: papel de membro é dado de segurança
    // e não pode esperar a janela global de 2 min (src/App.tsx:51).
    staleTime: 15_000,
    refetchOnWindowFocus: true,
    queryFn: async (): Promise<Member[]> => {
      const { data, error } = await supabase
        .from("organization_members")
        .select("id, user_id, role, created_at, scim_active")
        .eq("organization_id", orgId!)
        .order("created_at", { ascending: true });
      if (error) throw error;
      const rows = data ?? [];
      // Best-effort enrich with profile names. RLS on profiles only exposes the current
      // user's own row, so co-members will fall back to a truncated user_id label.
      const ids = rows.map(r => r.user_id);
      if (ids.length === 0) return rows;
      // Erro ignorado de proposito: enriquecimento best-effort de nome/avatar (ver comentario acima).
      const { data: profs } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url")
        .in("id", ids);
      const byId = new Map((profs ?? []).map(p => [p.id, p]));
      return rows.map(r => ({
        ...r,
        profile: byId.get(r.user_id)
          ? { full_name: byId.get(r.user_id)!.full_name, avatar_url: byId.get(r.user_id)!.avatar_url }
          : null,
      }));
    },
  });
}

export function useOrgInvites(orgId: string | null) {
  return useQuery({
    queryKey: ["org-invites", orgId],
    enabled: !!orgId,
    queryFn: async (): Promise<Invite[]> => {
      const { data, error } = await supabase
        .from("organization_invites")
        .select("id, token, role, email, created_by, expires_at, revoked, accepted_at, accepted_by, created_at")
        .eq("organization_id", orgId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const rows = (data ?? []) as Invite[];
      const ids = Array.from(
        new Set(
          rows.flatMap(r => [r.created_by, r.accepted_by].filter((x): x is string => !!x))
        )
      );
      if (ids.length === 0) return rows;
      // Erro ignorado de proposito: enriquecimento best-effort de nome/avatar (ver comentario acima).
      const { data: profs } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url")
        .in("id", ids);
      const byId = new Map((profs ?? []).map(p => [p.id, p]));
      return rows.map(r => ({
        ...r,
        created_by_profile: byId.get(r.created_by)
          ? { full_name: byId.get(r.created_by)!.full_name, avatar_url: byId.get(r.created_by)!.avatar_url }
          : null,
        accepted_by_profile: r.accepted_by && byId.get(r.accepted_by)
          ? { full_name: byId.get(r.accepted_by)!.full_name, avatar_url: byId.get(r.accepted_by)!.avatar_url }
          : null,
      }));
    },
  });
}

export function useCreateOrganization() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ name }: { name: string }) => {
      if (!user?.id) throw new Error("Não autenticado");
      const slug = name.toLowerCase().trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .slice(0, 40) + "-" + Math.random().toString(36).slice(2, 7);
      const { data, error } = await supabase
        .from("organizations")
        .insert({ name: name.trim(), slug, owner_id: user.id })
        .select("id, name, slug")
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-organizations"] });
      qc.invalidateQueries({ queryKey: ["workspace-activity"] });
    },
  });
}

export function useCreateInvite(orgId: string | null) {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ role, email }: { role: AppRole; email: string }) => {
      if (!orgId || !user?.id) throw new Error("Org ou usuário ausente");
      // A-005: o convite vale só para o e-mail informado. Sem e-mail válido o
      // banco recusa o INSERT, então a tela barra antes para dar mensagem clara.
      const destinatario = email.trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(destinatario)) {
        throw new Error("Informe o e-mail de quem vai receber o convite.");
      }
      const { data, error } = await supabase
        .from("organization_invites")
        .insert({ organization_id: orgId, role, email: destinatario, created_by: user.id })
        .select("id, token, email")
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["org-invites", orgId] });
      // A-105: o painel de atividade le a trilha de auditoria do convite.
      qc.invalidateQueries({ queryKey: ["workspace-activity", orgId] });
    },
  });
}

export function useRevokeInvite(orgId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from("organization_invites")
        .update({ revoked: true })
        .eq("id", id)
        .select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "Só administradores podem revogar convites.");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["org-invites", orgId] });
      // A-105: o painel de atividade le a trilha de auditoria do convite.
      qc.invalidateQueries({ queryKey: ["workspace-activity", orgId] });
    },
  });
}

export function useUpdateMemberRole(orgId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, role }: { id: string; role: AppRole }) => {
      const { data, error } = await supabase
        .from("organization_members")
        .update({ role })
        .eq("id", id)
        .select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "Só administradores podem alterar papéis.");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["org-members", orgId] }),
  });
}

// Suspender/reativar um membro sem remove-lo: escreve `scim_active`, a mesma
// coluna que o IdP desprovisiona. A RLS de UPDATE ja exige admin de org.
export function useSetMemberActive(orgId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ativo }: { id: string; ativo: boolean }) => {
      const { data, error } = await supabase
        .from("organization_members")
        .update({ scim_active: ativo })
        .eq("id", id)
        .select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "Só administradores podem suspender membros.");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["org-members", orgId] }),
  });
}

export interface ContagemDeRegistros {
  empresas: number;
  negocios: number;
  tarefas: number;
  atividades: number;
  campanhas: number;
}

export interface ResultadoReatribuicao extends ContagemDeRegistros {
  de: string;
  para: string;
}

export const totalDeRegistros = (d: ContagemDeRegistros) =>
  d.empresas + d.negocios + d.tarefas + d.atividades + d.campanhas;

// E031: conta no banco porque o RLS esconde do admin o que e private/team de outra pessoa.
export function useMemberRecordCounts(orgId: string | null, userId: string | null | undefined) {
  return useQuery({
    queryKey: ["registros-do-membro", orgId, userId],
    enabled: !!orgId && !!userId,
    staleTime: 0,
    queryFn: async (): Promise<ContagemDeRegistros> => {
      const { data, error } = await supabase.rpc("contar_registros_do_membro" as never, {
        p_org: orgId!,
        p_de: userId!,
      } as never);
      if (error) throw error;
      return data as unknown as ContagemDeRegistros;
    },
  });
}

// A7: move os registros de um membro para outro e limpa os caches das telas afetadas.
export function useReassignRecords(orgId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { de: string; para: string }): Promise<ResultadoReatribuicao> => {
      // RPC nova ainda nao esta nos tipos gerados (types.ts vem do banco de producao);
      // o cast segue o padrao `as never` usado em useRolePermissions.ts:102.
      const { data, error } = await supabase.rpc("reatribuir_registros" as never, {
        p_org: orgId!,
        p_de: vars.de,
        p_para: vars.para,
      } as never);
      if (error) throw error;
      return data as unknown as ResultadoReatribuicao;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["companies-virtual"] });
      qc.invalidateQueries({ queryKey: ["deals"] });
      qc.invalidateQueries({ queryKey: ["deal-tasks"] });
      qc.invalidateQueries({ queryKey: ["deal-activities"] });
      qc.invalidateQueries({ queryKey: ["campaigns"] });
      qc.invalidateQueries({ queryKey: ["registros-do-membro", orgId] });
    },
  });
}

// A7: troca o dono da organizacao (somente o dono atual).
export function useTransferOwnership(orgId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (novoDono: string) => {
      const { data, error } = await supabase.rpc("transferir_propriedade" as never, {
        p_org: orgId!,
        p_novo_dono: novoDono,
      } as never);
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-organizations"] });
      qc.invalidateQueries({ queryKey: ["org-members", orgId] });
    },
  });
}

export interface ResultadoExclusaoWorkspace {
  organizacao: string;
  nome: string;
  membros: number;
  audit_logs_arquivados: number;
}

// R1.7: exclui o workspace inteiro (somente o dono, nome exato como confirmação).
// O DELETE direto em `organizations` nunca funcionou: a policy filtra a linha
// (HTTP 200 com `[]`) e, por baixo, `audit_logs` e a FK `RESTRICT` travavam.
// Toda a operação vive em `excluir_workspace`, que arquiva a auditoria em
// `organizations_deleted_audit` antes de expurgar.
export function useDeleteOrganization(orgId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (confirmacao: string): Promise<ResultadoExclusaoWorkspace> => {
      if (!orgId) throw new Error("Workspace ausente");
      // RPC nova ainda nao esta nos tipos gerados (types.ts vem do banco de producao);
      // mesmo padrao `as never` de useTransferOwnership acima.
      const { data, error } = await supabase.rpc("excluir_workspace" as never, {
        p_org: orgId,
        p_confirmacao: confirmacao,
      } as never);
      if (error) throw error;
      return data as unknown as ResultadoExclusaoWorkspace;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-organizations"] });
      qc.invalidateQueries({ queryKey: ["org-members", orgId] });
      qc.invalidateQueries({ queryKey: ["workspace-activity"] });
    },
  });
}

export function useRemoveMember(orgId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from("organization_members")
        .delete()
        .eq("id", id)
        .select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "Só administradores podem remover membros.");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["org-members", orgId] }),
  });
}
