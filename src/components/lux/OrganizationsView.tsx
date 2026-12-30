import { useState } from "react";
import { useResetOnChange } from "@/hooks/useSyncedState";
import { Building2, Plus, Users, Shield, Loader2, Undo2, Trash2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/auth-context";
import {
  useMyOrganizations, useActiveOrganization, useOrgMembers, useOrgInvites,
  useCreateOrganization, useCreateInvite, useRevokeInvite,
  useUpdateMemberRole, useRemoveMember, useSetMemberActive, useTransferOwnership,
  useDeleteOrganization, useMemberRecordCounts, totalDeRegistros, type AppRole,
} from "@/hooks/useOrganizations";
import { EmptyState } from "@/components/lux/EmptyState";
import { DataError } from "@/components/lux/DataError";
import { PermissionsMatrix } from "@/components/lux/permissions/PermissionsMatrix";
import { MembershipAuditLog } from "@/components/lux/organizations/MembershipAuditLog";
import { MemberRow } from "@/components/lux/organizations/MemberRow";
import {
  TransferRecordsDialog, ListaDeRegistros,
} from "@/components/lux/organizations/TransferRecordsDialog";
import { downloadCSV } from "@/lib/exportCSV";
import { WorkspaceSelector } from "./organizations/WorkspaceSelector";
import { InviteSection } from "./organizations/InviteSection";
import { ActivityHistory } from "./organizations/ActivityHistory";
import { TeamsSection } from "./organizations/TeamsSection";
import { traduzirErroTecnico } from "@/lib/mensagensDeErro";

const ROLE_LABEL: Record<AppRole, string> = { admin: "Admin", manager: "Gerente", sdr: "SDR", viewer: "Viewer" };

export const OrganizationsView = () => {
  const { user } = useAuth();
  const { data: orgs, isLoading, error, refetch } = useMyOrganizations();
  const { activeOrgId, activeOrg, setActive } = useActiveOrganization();
  const { data: members } = useOrgMembers(activeOrgId);
  const { data: invites } = useOrgInvites(activeOrgId);

  const createOrg = useCreateOrganization();
  const createInvite = useCreateInvite(activeOrgId);
  const revokeInvite = useRevokeInvite(activeOrgId);
  const updateRole = useUpdateMemberRole(activeOrgId);
  const removeMember = useRemoveMember(activeOrgId);
  const setMemberActive = useSetMemberActive(activeOrgId);
  const transferOwnership = useTransferOwnership(activeOrgId);
  const deleteOrg = useDeleteOrganization(activeOrgId);

  const [newOrgName, setNewOrgName] = useState("");
  const [newOrgOpen, setNewOrgOpen] = useState(false);
  const [inviteRole, setInviteRole] = useState<AppRole>("viewer");
  // A2/R1.3: e-mail de quem vai receber o convite (vazio = so copiar o link).
  const [inviteEmail, setInviteEmail] = useState("");
  const [removeTarget, setRemoveTarget] = useState<{ id: string; user_id: string; nome: string; label: string; isMe: boolean } | null>(null);
  // A7: reatribuicao de registros e transferencia de propriedade
  const [recordsTarget, setRecordsTarget] = useState<{ user_id: string; nome: string } | null>(null);
  const [ownershipTarget, setOwnershipTarget] = useState<{ user_id: string; nome: string } | null>(null);
  const [memberFilter, setMemberFilter] = useState<"all" | "active">("all");
  const [inviteFilter, setInviteFilter] = useState<"all" | "pending" | "accepted" | "revoked" | "expired">("all");
  const [revokeTarget, setRevokeTarget] = useState<{ id: string; role: AppRole; token: string } | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  // R1.7: exclusão do workspace (só o dono). O nome digitado é a confirmação.
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");

  // Histórico local de reenvios por token original do convite.
  // Mantido em localStorage por organização, pois o backend não persiste essa relação.
  type ResendEntry = { at: number; newToken: string };
  type ResendHistory = Record<string, ResendEntry[]>;
  const resendStorageKey = activeOrgId ? `lux:invite-resends:${activeOrgId}` : null;
  // O histórico é local; trocar de organização recomeça do que estiver gravado.
  const [resendHistory, setResendHistory] = useResetOnChange<ResendHistory>(
    resendStorageKey ?? "",
    () => {
      if (!resendStorageKey) return {};
      try {
        const raw = localStorage.getItem(resendStorageKey);
        return raw ? (JSON.parse(raw) as ResendHistory) : {};
      } catch {
        return {};
      }
    },
  );
  const recordResend = (originalToken: string, newToken: string) => {
    if (!resendStorageKey) return;
    setResendHistory(prev => {
      const next = { ...prev };
      const list = next[originalToken] ? [...next[originalToken]] : [];
      list.unshift({ at: Date.now(), newToken });
      next[originalToken] = list.slice(0, 10);
      try { localStorage.setItem(resendStorageKey, JSON.stringify(next)); } catch { /* quota */ }
      return next;
    });
  };

  // Quando clicado em "Aceito por X" num convite, destacamos a linha
  // do membro correspondente na lista acima e fazemos scroll até ela.
  const [highlightedMemberId, setHighlightedMemberId] = useState<string | null>(null);
  const focusMemberByUserId = (userId: string | null) => {
    if (!userId) return;
    const member = (members ?? []).find((m) => m.user_id === userId);
    if (!member) {
      toast({
        title: "Usuário não está mais neste workspace",
        description: "O membro pode ter saído ou sido removido.",
      });
      return;
    }
    setHighlightedMemberId(member.id);
    requestAnimationFrame(() => {
      const el = document.getElementById(`org-member-${member.id}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    window.setTimeout(() => setHighlightedMemberId((id) => (id === member.id ? null : id)), 2400);
  };

  const myMembership = (members ?? []).find(m => m.user_id === user?.id);
  const isAdmin = myMembership?.role === "admin";
  // E031: avisa o que ficaria sem responsavel. So admin conta e transfere.
  const contagemDaRemocao = useMemberRecordCounts(activeOrgId, isAdmin ? removeTarget?.user_id : null);
  const registrosDaRemocao = contagemDaRemocao.data;
  const temRegistros = !!registrosDaRemocao && totalDeRegistros(registrosDaRemocao) > 0;
  const myRole = (myMembership?.role as AppRole | undefined) ?? null;
  // R1.7: só o dono (organizations.owner_id) pode excluir o workspace — a RPC
  // recusa qualquer outro, e a tela nem oferece a ação.
  const isOwner = !!user?.id && activeOrg?.organizations.owner_id === user.id;

  const filteredMembers = (members ?? []).filter((m) => {
    if (memberFilter === "all") return true;
    return m.scim_active !== false;
  });
  const activeMembersCount = (members ?? []).filter((m) => m.scim_active !== false).length;

  const now = new Date();
  const inviteCounts = (invites ?? []).reduce(
    (acc, inv) => {
      const expired = new Date(inv.expires_at) < now;
      const used = !!inv.accepted_at;
      if (inv.revoked) acc.revoked++;
      else if (used) acc.accepted++;
      else if (expired) acc.expired++;
      else acc.pending++;
      return acc;
    },
    { pending: 0, accepted: 0, revoked: 0, expired: 0 }
  );

  const filteredInvites = (invites ?? []).filter((inv) => {
    if (inviteFilter === "all") return true;
    const expired = new Date(inv.expires_at) < now;
    const used = !!inv.accepted_at;
    if (inviteFilter === "revoked") return inv.revoked;
    if (inviteFilter === "accepted") return !inv.revoked && used;
    if (inviteFilter === "expired") return !inv.revoked && !used && expired;
    if (inviteFilter === "pending") return !inv.revoked && !used && !expired;
    return true;
  });

  const nomeDoMembro = (m: { user_id: string; profile?: { full_name: string | null } | null }) =>
    m.profile?.full_name?.trim() || `${m.user_id.slice(0, 8)}…`;

  const handleTransferOwnership = () => {
    if (!ownershipTarget) return;
    transferOwnership.mutate(ownershipTarget.user_id, {
      onSuccess: () => {
        toast({
          title: "Propriedade transferida",
          description: `${ownershipTarget.nome} agora e o dono da organizacao.`,
        });
        setOwnershipTarget(null);
      },
      onError: (e) => {
        toast({ title: "Erro ao transferir", description: (e as Error).message, variant: "destructive" });
        setOwnershipTarget(null);
      },
    });
  };

  const handleDeleteWorkspace = () => {
    deleteOrg.mutate(deleteConfirm, {
      onSuccess: (r) => {
        toast({
          title: "Workspace excluído",
          description: `"${r.nome}" foi apagado com ${r.membros} membro(s). A auditoria ficou arquivada para governança.`,
        });
        setDeleteOpen(false);
        setDeleteConfirm("");
      },
      onError: (e) => {
        toast({ title: "Erro ao excluir workspace", description: (e as Error).message, variant: "destructive" });
      },
    });
  };

  const handleCreate = async () => {    const name = newOrgName.trim();
    if (name.length < 2) {
      toast({ title: "Nome muito curto", variant: "destructive" });
      return;
    }
    try {
      const created = await createOrg.mutateAsync({ name });
      setActive(created.id);
      setNewOrgName("");
      setNewOrgOpen(false);
      toast({ title: "Workspace criado", description: created.name });
    } catch (e) {
      toast({ title: "Erro ao criar", description: (e as Error).message, variant: "destructive" });
    }
  };

  const handleCreateInvite = async () => {
    try {
      // A-005: o link so vale para o e-mail informado — quem receber o link por
      // engano nao consegue aceitar.
      const created = await createInvite.mutateAsync({ role: inviteRole, email: inviteEmail });
      const url = `${window.location.origin}/invite/${created.token}`;
      await navigator.clipboard.writeText(url);
      setInviteEmail("");
      toast({ title: "Link copiado", description: `Convite gerado para ${created.email}. O link so funciona nessa conta.` });
    } catch (e) {
      toast({ title: "Erro", description: (e as Error).message, variant: "destructive" });
    }
  };

  /**
   * A2/R1.3: gera o convite e entrega o MESMO link pela conta de e-mail
   * conectada de quem convida (acao `invite-org` do campaign-dispatch).
   * Se o envio falhar, o link continua copiado para o admin mandar a mao.
   */
  const handleInvitePorEmail = async () => {
    const destinatario = inviteEmail.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(destinatario)) {
      toast({ title: "E-mail invalido", description: "Informe o e-mail de quem vai receber o convite.", variant: "destructive" });
      return;
    }
    let url = "";
    try {
      const created = await createInvite.mutateAsync({ role: inviteRole, email: destinatario });
      url = `${window.location.origin}/invite/${created.token}`;
      const { data, error } = await supabase.functions.invoke("campaign-dispatch", {
        body: { action: "invite-org", invite_token: created.token, email: destinatario, invite_url: url },
      });
      if (error) throw error;
      const resposta = data as { ok?: boolean; error?: string; hint?: string; from?: string };
      if (!resposta?.ok) throw new Error(resposta?.hint || resposta?.error || "Falha ao enviar");
      setInviteEmail("");
      toast({
        title: "Convite enviado",
        description: `E-mail enviado para ${destinatario} por ${resposta.from ?? "sua conta conectada"}.`,
      });
    } catch (e) {
      if (url) {
        try { await navigator.clipboard.writeText(url); } catch { /* clipboard bloqueado */ }
      }
      toast({
        title: "Nao foi possivel enviar por e-mail",
        description: url
          ? `${traduzirErroTecnico((e as Error).message)} — o link do convite foi copiado para voce enviar manualmente.`
          : (e as Error).message,
        variant: "destructive",
      });
    }
  };

  const copyInviteLink = async (token: string) => {
    const url = `${window.location.origin}/invite/${token}`;
    await navigator.clipboard.writeText(url);
    toast({ title: "Link copiado" });
  };

  const handleResendInvite = async (inv: { id: string; role: AppRole; revoked: boolean; accepted_at: string | null; token: string; email: string | null }) => {
    try {
      // Generate a fresh invite with the same role
      // A-005: o reenvio mantem o e-mail do convite original; convite de legado
      // (sem e-mail) exige que o admin informe para quem e, no campo acima.
      const destinatario = inv.email ?? inviteEmail.trim();
      if (!destinatario) {
        toast({
          title: "Informe o e-mail",
          description: "Este convite antigo nao guarda para quem foi emitido. Escreva o e-mail no campo acima e reenvie.",
          variant: "destructive",
        });
        return;
      }
      const created = await createInvite.mutateAsync({ role: inv.role, email: destinatario });
      // Revoke the previous one if it was still pending (not accepted, not already revoked)
      let anteriorRevogado = true;
      if (!inv.revoked && !inv.accepted_at) {
        try { await revokeInvite.mutateAsync(inv.id); } catch { anteriorRevogado = false; }
      }
      // Registrar no histórico local de reenvios (chaveado pelo token original).
      recordResend(inv.token, created.token);
      const url = `${window.location.origin}/invite/${created.token}`;
      await navigator.clipboard.writeText(url);
      toast({
        title: "Convite reenviado",
        description: anteriorRevogado
          ? "Novo link gerado e copiado para a área de transferência."
          : "Novo link copiado, mas o convite anterior NÃO foi revogado (sem permissão) — cancele-o manualmente.",
      });
    } catch (e) {
      toast({ title: "Erro ao reenviar", description: (e as Error).message, variant: "destructive" });
    }
  };

  const handleExportInvites = () => {
    const list = filteredInvites ?? [];
    if (list.length === 0) {
      toast({ title: "Nada para exportar", description: "Nenhum convite no filtro atual.", variant: "destructive" });
      return;
    }
    const now = new Date();
    const rows = list.map((inv) => {
      const expired = new Date(inv.expires_at) < now;
      const used = !!inv.accepted_at;
      const status = used ? "aceito" : inv.revoked ? "revogado" : expired ? "expirado" : "pendente";
      const resends = resendHistory[inv.token] ?? [];
      return {
        token: inv.token,
        role: ROLE_LABEL[inv.role],
        status,
        criado_por_nome: inv.created_by_profile?.full_name?.trim() ?? "",
        criado_por_id: inv.created_by,
        criado_em: new Date(inv.created_at).toISOString(),
        expira_em: new Date(inv.expires_at).toISOString(),
        aceito_por_nome: inv.accepted_by_profile?.full_name?.trim() ?? "",
        aceito_por_id: inv.accepted_by ?? "",
        aceito_em: inv.accepted_at ? new Date(inv.accepted_at).toISOString() : "",
        revogado: inv.revoked ? "sim" : "nao",
        reenvios: resends.length,
        ultimo_reenvio_em: resends[0] ? new Date(resends[0].at).toISOString() : "",
      };
    });
    const orgSlug = activeOrg?.organizations.slug ?? "workspace";
    const stamp = now.toISOString().slice(0, 19).replace(/[:T]/g, "-");
    downloadCSV(rows, `convites-${orgSlug}-${stamp}.csv`);
    toast({ title: "CSV exportado", description: `${rows.length} convite${rows.length === 1 ? "" : "s"} no arquivo.` });
  };

  const handleRoleChange = async (
    member: { id: string; role: AppRole; user_id: string; profile?: { full_name: string | null } | null },
    newRole: AppRole
  ) => {
    if (member.role === newRole) return;
    const previousRole = member.role;
    const label = member.user_id === user?.id
      ? "Você"
      : member.profile?.full_name?.trim() || `${member.user_id.slice(0, 8)}…`;
    try {
      await updateRole.mutateAsync({ id: member.id, role: newRole });
      toast({
        title: "Papel atualizado",
        description: `${label}: ${ROLE_LABEL[previousRole]} → ${ROLE_LABEL[newRole]}`,
        action: (
          <button
            onClick={() => handleRoleChange({ ...member, role: newRole }, previousRole)}
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            <Undo2 className="h-3 w-3" /> Desfazer
          </button>
        ) as unknown as undefined,
      });
    } catch (e) {
      toast({
        title: "Falha ao alterar papel",
        description: (e as Error).message,
        variant: "destructive",
      });
    }
  };

  const handleSetActive = async (
    member: { id: string; scim_active?: boolean | null; user_id: string; profile?: { full_name: string | null } | null },
    ativo: boolean
  ) => {
    const label = member.user_id === user?.id
      ? "Você"
      : member.profile?.full_name?.trim() || `${member.user_id.slice(0, 8)}…`;
    try {
      await setMemberActive.mutateAsync({ id: member.id, ativo });
      toast({
        title: ativo ? "Acesso reativado" : "Acesso suspenso",
        description: ativo
          ? `${label} voltou a acessar os dados desta organização.`
          : `${label} perdeu o acesso aos dados desta organização.`,
      });
    } catch (e) {
      toast({
        title: ativo ? "Falha ao reativar membro" : "Falha ao suspender membro",
        description: (e as Error).message,
        variant: "destructive",
      });
    }
  };

  const handleRevokeInvite = async (inv: { id: string; role: AppRole; token: string }) => {
    setRevokingId(inv.id);
    try {
      await revokeInvite.mutateAsync(inv.id);
      toast({
        title: "Convite revogado",
        description: `Link ${ROLE_LABEL[inv.role]} (${inv.token.slice(0, 8)}…) não pode mais ser usado.`,
      });
      setRevokeTarget(null);
    } catch (e) {
      toast({
        title: "Falha ao revogar",
        description: (e as Error).message,
        variant: "destructive",
      });
    } finally {
      setRevokingId(null);
    }
  };

  if (error) {
    return <DataError message={traduzirErroTecnico((error as Error).message)} onRetry={() => refetch()} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Building2 className="h-6 w-6 text-primary" />
            Workspaces
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Gerencie organizações, membros e convites por papel
          </p>
        </div>
        <Dialog open={newOrgOpen} onOpenChange={setNewOrgOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" /> Novo workspace</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Criar novo workspace</DialogTitle>
              <DialogDescription>
                Você será automaticamente o administrador e poderá convidar membros depois.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="org-name">Nome do workspace</Label>
              <Input
                id="org-name"
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                placeholder="Ex: Acme Sales Team"
                maxLength={60}
                onKeyDown={(e) => { if (e.key === "Enter") handleCreate(); }}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setNewOrgOpen(false)}>Cancelar</Button>
              <Button onClick={handleCreate} disabled={createOrg.isPending}>
                {createOrg.isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
                Criar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="glass rounded-lg p-8 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : !orgs || orgs.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="Nenhum workspace ainda"
          description="Crie seu primeiro workspace para colaborar com a equipe."
          actionLabel="Novo workspace"
          onAction={() => setNewOrgOpen(true)}
        />
      ) : (
        <>
          <WorkspaceSelector orgs={orgs} activeOrgId={activeOrgId} setActive={setActive} />

          {activeOrg && (
            <>
              {/* Members */}
              <div className="glass rounded-lg overflow-hidden">
                <div className="p-4 border-b border-border/40 flex items-center justify-between flex-wrap gap-3">
                  <h3 className="font-semibold text-foreground text-sm flex items-center gap-2">
                    <Users className="h-4 w-4 text-primary" />
                    Membros ({members?.length ?? 0})
                  </h3>
                  <Tabs value={memberFilter} onValueChange={(v) => setMemberFilter(v as typeof memberFilter)}>
                    <TabsList className="h-8">
                      <TabsTrigger value="all" className="text-xs h-6 px-2.5">Todos ({members?.length ?? 0})</TabsTrigger>
                      <TabsTrigger value="active" className="text-xs h-6 px-2.5">Ativos ({activeMembersCount})</TabsTrigger>
                    </TabsList>
                  </Tabs>
                </div>
                <div className="divide-y divide-border/20">
                  {filteredMembers.length === 0 ? (
                    <div className="p-8 text-center text-sm text-muted-foreground">Nenhum membro neste filtro.</div>
                    ) : filteredMembers.map((m, i) => (
                      <MemberRow
                        key={m.id}
                        member={m}
                        isOwner={activeOrg.organizations.owner_id === m.user_id}
                        isMe={m.user_id === user?.id}
                        isAdmin={isAdmin}
                        highlightedMemberId={highlightedMemberId}
                        index={i}
                        onRoleChange={handleRoleChange}
                        onSetActive={isAdmin ? handleSetActive : undefined}
                        onRemove={(member) => setRemoveTarget({ id: member.id, user_id: member.user_id, nome: nomeDoMembro(member), label: member.user_id === user?.id ? "Você" : nomeDoMembro(member), isMe: member.user_id === user?.id })}
                        isCurrentUserOwner={activeOrg.organizations.owner_id === user?.id}
                        onTransferRecords={(member) => setRecordsTarget({ user_id: member.user_id, nome: nomeDoMembro(member) })}
                        onTransferOwnership={(member) => setOwnershipTarget({ user_id: member.user_id, nome: nomeDoMembro(member) })}
                      />
                    ))}
                </div>
              </div>

              {/* Invites */}
              {isAdmin && (
                <InviteSection
                  invites={invites ?? []}
                  inviteRole={inviteRole}
                  setInviteRole={setInviteRole}
                  inviteEmail={inviteEmail}
                  setInviteEmail={setInviteEmail}
                  handleInvitePorEmail={handleInvitePorEmail}
                  inviteFilter={inviteFilter}
                  setInviteFilter={setInviteFilter}
                  handleCreateInvite={handleCreateInvite}
                  handleExportInvites={handleExportInvites}
                  createInvitePending={createInvite.isPending}
                  filteredInvites={filteredInvites}
                  inviteCounts={inviteCounts}
                  resendHistory={resendHistory}
                  focusMemberByUserId={focusMemberByUserId}
                  copyInviteLink={copyInviteLink}
                  handleResendInvite={handleResendInvite}
                  setRevokeTarget={setRevokeTarget}
                  revokingId={revokingId}
                />
              )}

              <ActivityHistory orgId={activeOrgId} />

              {/* Times da organização — base da visibilidade "time" (gap A4) */}
              <TeamsSection
                orgId={activeOrgId}
                membros={members ?? []}
                canManage={myRole === "admin" || myRole === "manager"}
              />

              {/* Persistent membership audit log (admins only) */}
              {isAdmin && (
                <MembershipAuditLog orgId={activeOrgId} currentUserId={user?.id ?? null} />
              )}

              {/* Permissions matrix */}
              <div className="glass rounded-lg overflow-hidden">
                <div className="p-4 border-b border-border/40">
                  <h3 className="font-semibold text-foreground text-sm flex items-center gap-2">
                    <Shield className="h-4 w-4 text-primary" />
                    Matriz de permissões
                  </h3>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    O que cada papel pode fazer em cada entidade do sistema.
                  </p>
                </div>
                <div className="p-4">
                  <PermissionsMatrix currentRole={myRole} editable={myRole === "admin"} />
                </div>
              </div>

              {/* R1.7: zona de perigo — exclusão definitiva, só pelo dono. */}
              {isOwner && (
                <div className="glass rounded-lg overflow-hidden border border-destructive/40">
                  <div className="p-4 border-b border-destructive/30 bg-destructive/5">
                    <h3 className="font-semibold text-destructive text-sm flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4" />
                      Zona de perigo
                    </h3>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Ações que não podem ser desfeitas pelo sistema.
                    </p>
                  </div>
                  <div className="p-4 flex items-start justify-between gap-4 flex-wrap">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">Excluir este workspace</p>
                      <p className="text-xs text-muted-foreground mt-1 max-w-lg">
                        Apaga "{activeOrg.organizations.name}" e tudo dentro dele: empresas, negócios,
                        contatos, campanhas, automações, convites e membros. Nada pode ser restaurado pela
                        tela. A trilha de auditoria fica arquivada para governança.
                      </p>
                    </div>
                    <Button
                      variant="destructive"
                      size="sm"
                      className="gap-1.5 shrink-0"
                      onClick={() => { setDeleteConfirm(""); setDeleteOpen(true); }}
                      data-testid="danger-delete-workspace"
                    >
                      <Trash2 className="h-4 w-4" />
                      Excluir workspace
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}

      <TransferRecordsDialog
        open={!!recordsTarget}
        onOpenChange={(o) => !o && setRecordsTarget(null)}
        orgId={activeOrgId}
        origem={recordsTarget}
        membros={members ?? []}
      />

      <AlertDialog open={!!ownershipTarget} onOpenChange={(o) => !o && setOwnershipTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Transferir a propriedade da organizacao?</AlertDialogTitle>
            <AlertDialogDescription>
              {ownershipTarget?.nome} passa a ser o dono de "{activeOrg?.organizations.name}" — pode excluir o
              workspace e gerenciar todos os membros. Voce continua como admin. Esta acao pode ser revertida
              somente pelo novo dono.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={transferOwnership.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleTransferOwnership} disabled={transferOwnership.isPending}>
              Transferir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteOpen} onOpenChange={(o) => { setDeleteOpen(o); if (!o) setDeleteConfirm(""); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir "{activeOrg?.organizations.name}" definitivamente?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p>
                  Tudo dentro deste workspace será apagado: empresas, negócios, contatos, campanhas,
                  automações, convites e membros. Não existe desfazer pela tela — a trilha de auditoria
                  fica arquivada apenas para governança.
                </p>
                <div className="space-y-1.5">
                  <Label htmlFor="delete-org-confirm" className="text-xs">
                    Digite <span className="font-mono font-semibold text-foreground">{activeOrg?.organizations.name}</span> para confirmar
                  </Label>
                  <Input
                    id="delete-org-confirm"
                    value={deleteConfirm}
                    onChange={(e) => setDeleteConfirm(e.target.value)}
                    autoComplete="off"
                    placeholder={activeOrg?.organizations.name ?? ""}
                    data-testid="danger-delete-confirm"
                  />
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteOrg.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); handleDeleteWorkspace(); }}
              disabled={deleteOrg.isPending || deleteConfirm.trim() !== (activeOrg?.organizations.name ?? "")}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="danger-delete-submit"
            >
              {deleteOrg.isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              Excluir para sempre
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Some enquanto a transferencia esta aberta e volta com a contagem nova. */}
      <AlertDialog open={!!removeTarget && !recordsTarget} onOpenChange={(o) => !o && setRemoveTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {removeTarget?.isMe ? "Sair do workspace?" : "Remover membro?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {removeTarget?.isMe
                ? `Você perderá acesso a "${activeOrg?.organizations.name}" e a todos os dados deste workspace. Você pode ser convidado novamente por um admin.`
                : `${removeTarget?.label} perderá acesso a este workspace imediatamente. Esta ação pode ser desfeita gerando um novo convite.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {contagemDaRemocao.isFetching ? (
            <p className="text-xs text-muted-foreground">Contando os registros...</p>
          ) : contagemDaRemocao.error ? (
            <p className="text-xs text-destructive">
              Não foi possível contar os registros. Remover agora pode deixar dados sem responsável.
            </p>
          ) : temRegistros ? (
            <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs space-y-1">
              <p className="text-foreground">
                Há registros no nome de {removeTarget?.isMe ? "você" : removeTarget?.label}. Sem transferir,
                eles ficam sem responsável.
              </p>
              <ListaDeRegistros dados={registrosDaRemocao} />
            </div>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            {temRegistros && removeTarget && (
              <Button
                variant="outline"
                onClick={() => setRecordsTarget({ user_id: removeTarget.user_id, nome: removeTarget.nome })}
              >
                Transferir antes
              </Button>
            )}
            <AlertDialogAction
              disabled={contagemDaRemocao.isFetching}
              onClick={() => {
                if (!removeTarget) return;
                removeMember.mutate(removeTarget.id, {
                  onSuccess: () => {
                    toast({
                      title: removeTarget.isMe ? "Você saiu do workspace" : "Membro removido",
                    });
                  },
                  onError: (e) => {
                    toast({ title: "Erro", description: (e as Error).message, variant: "destructive" });
                  },
                });
                setRemoveTarget(null);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {removeTarget?.isMe ? "Sair" : "Remover"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={!!revokeTarget}
        onOpenChange={(o) => !o && !revokingId && setRevokeTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revogar este convite?</AlertDialogTitle>
            <AlertDialogDescription>
              O link <span className="font-mono text-foreground/80">{revokeTarget?.token.slice(0, 12)}…</span>{" "}
              ({revokeTarget ? ROLE_LABEL[revokeTarget.role] : ""}) deixará de funcionar imediatamente.
              Quem ainda não aceitou não conseguirá entrar pelo link. Esta ação não pode ser desfeita —
              gere um novo convite se precisar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!revokingId}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={!!revokingId}
              onClick={(e) => {
                e.preventDefault();
                if (revokeTarget) handleRevokeInvite(revokeTarget);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-2"
            >
              {revokingId ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              Revogar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
