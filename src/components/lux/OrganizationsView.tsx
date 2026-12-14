import { useState } from "react";
import { useResetOnChange } from "@/hooks/useSyncedState";
import { Building2, Plus, Users, Shield, Loader2, Undo2 } from "lucide-react";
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
  useUpdateMemberRole, useRemoveMember, useSetMemberActive, useTransferOwnership, type AppRole,
} from "@/hooks/useOrganizations";
import { EmptyState } from "@/components/lux/EmptyState";
import { DataError } from "@/components/lux/DataError";
import { PermissionsMatrix } from "@/components/lux/permissions/PermissionsMatrix";
import { MembershipAuditLog } from "@/components/lux/organizations/MembershipAuditLog";
import { MemberRow } from "@/components/lux/organizations/MemberRow";
import { TransferRecordsDialog } from "@/components/lux/organizations/TransferRecordsDialog";
import { downloadCSV } from "@/lib/exportCSV";
import { WorkspaceSelector } from "./organizations/WorkspaceSelector";
import { InviteSection } from "./organizations/InviteSection";
import { ActivityHistory } from "./organizations/ActivityHistory";
import { TeamsSection } from "./organizations/TeamsSection";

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

  const [newOrgName, setNewOrgName] = useState("");
  const [newOrgOpen, setNewOrgOpen] = useState(false);
  const [inviteRole, setInviteRole] = useState<AppRole>("viewer");
  // A2/R1.3: e-mail de quem vai receber o convite (vazio = so copiar o link).
  const [inviteEmail, setInviteEmail] = useState("");
  const [removeTarget, setRemoveTarget] = useState<{ id: string; label: string; isMe: boolean } | null>(null);
  // A7: reatribuicao de registros e transferencia de propriedade
  const [recordsTarget, setRecordsTarget] = useState<{ user_id: string; nome: string } | null>(null);
  const [ownershipTarget, setOwnershipTarget] = useState<{ user_id: string; nome: string } | null>(null);
  const [memberFilter, setMemberFilter] = useState<"all" | "active">("all");
  const [inviteFilter, setInviteFilter] = useState<"all" | "pending" | "accepted" | "revoked" | "expired">("all");
  const [revokeTarget, setRevokeTarget] = useState<{ id: string; role: AppRole; token: string } | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);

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

  type ActivityEntry = {
    id: string;
    at: number;
    icon: "role" | "revoke" | "resend" | "remove" | "create" | "suspend" | "reactivate";
    title: string;
    detail: string;
  };
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const pushActivity = (entry: Omit<ActivityEntry, "id" | "at">) => {
    setActivity(prev => [
      { id: crypto.randomUUID(), at: Date.now(), ...entry },
      ...prev,
    ].slice(0, 12));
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
  const myRole = (myMembership?.role as AppRole | undefined) ?? null;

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
        pushActivity({
          icon: "role",
          title: "Propriedade transferida",
          detail: `Novo dono: ${ownershipTarget.nome}.`,
        });
        setOwnershipTarget(null);
      },
      onError: (e) => {
        toast({ title: "Erro ao transferir", description: (e as Error).message, variant: "destructive" });
        setOwnershipTarget(null);
      },
    });
  };

  const handleCreate = async () => {
    const name = newOrgName.trim();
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
      const created = await createInvite.mutateAsync({ role: inviteRole });
      const url = `${window.location.origin}/invite/${created.token}`;
      await navigator.clipboard.writeText(url);
      toast({ title: "Link copiado", description: "Convite gerado e link copiado para a área de transferência." });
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
      const created = await createInvite.mutateAsync({ role: inviteRole });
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
      pushActivity({
        icon: "role",
        title: "Convite enviado por e-mail",
        detail: `${destinatario} · papel ${ROLE_LABEL[inviteRole]}.`,
      });
    } catch (e) {
      if (url) {
        try { await navigator.clipboard.writeText(url); } catch { /* clipboard bloqueado */ }
      }
      toast({
        title: "Nao foi possivel enviar por e-mail",
        description: url
          ? `${(e as Error).message} — o link do convite foi copiado para voce enviar manualmente.`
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

  const handleResendInvite = async (inv: { id: string; role: AppRole; revoked: boolean; accepted_at: string | null; token: string }) => {
    try {
      // Generate a fresh invite with the same role
      const created = await createInvite.mutateAsync({ role: inv.role });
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
      pushActivity({
        icon: "resend",
        title: "Convite reenviado",
        detail: `Novo link ${ROLE_LABEL[inv.role]} gerado (${anteriorRevogado ? "anterior revogado" : "anterior segue válido"}).`,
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
      pushActivity({
        icon: "role",
        title: "Papel alterado",
        detail: `${label}: ${ROLE_LABEL[previousRole]} → ${ROLE_LABEL[newRole]}`,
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
      pushActivity({
        icon: ativo ? "reactivate" : "suspend",
        title: ativo ? "Membro reativado" : "Membro suspenso",
        detail: label,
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
      pushActivity({
        icon: "revoke",
        title: "Convite revogado",
        detail: `${ROLE_LABEL[inv.role]} · token ${inv.token.slice(0, 8)}…`,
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
    return <DataError message={(error as Error).message} onRetry={() => refetch()} />;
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
                        onRemove={(member) => setRemoveTarget({ id: member.id, label: member.user_id === user?.id ? "Você" : member.profile?.full_name?.trim() || `${member.user_id.slice(0, 8)}…`, isMe: member.user_id === user?.id })}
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

              <ActivityHistory activity={activity} onClear={() => setActivity([])} />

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

      <AlertDialog open={!!removeTarget} onOpenChange={(o) => !o && setRemoveTarget(null)}>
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
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!removeTarget) return;
                removeMember.mutate(removeTarget.id, {
                  onSuccess: () => {
                    toast({
                      title: removeTarget.isMe ? "Você saiu do workspace" : "Membro removido",
                    });
                    pushActivity({
                      icon: "remove",
                      title: removeTarget.isMe ? "Saída do workspace" : "Membro removido",
                      detail: removeTarget.label,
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
