import { useMemo, useState } from "react";
import { useConfirmarAcao } from "@/hooks/useConfirmarAcao";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Trash2, UserMinus, UserPlus, Users2, Pencil, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { db } from "@/integrations/supabase/withOrg";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/hooks/use-toast";
import { exigirLinhaGravada } from "@/lib/write-guard";

interface TeamsSectionProps {
  orgId: string | null;
  /** Membros da organização (useOrgMembers) — fonte dos nomes para escolher quem entra no time. */
  membros: { user_id: string; profile?: { full_name: string | null } | null }[];
  /** Só manager/admin criam, renomeiam e excluem times (RLS exige has_org_role manager). */
  canManage: boolean;
}

interface Time {
  id: string;
  name: string;
}

interface VinculoTime {
  team_id: string;
  user_id: string;
}

const nomeDoMembro = (
  membros: TeamsSectionProps["membros"],
  userId: string,
): string =>
  membros.find((m) => m.user_id === userId)?.profile?.full_name?.trim() || `${userId.slice(0, 8)}…`;

/**
 * Times da organização (gap A4). Sem time não existe como compartilhar um
 * registro só com um grupo — a visibilidade "time" ficaria impossível de
 * configurar na prática, então esta tela é parte da funcionalidade, não um extra.
 */
export const TeamsSection = ({ orgId, membros, canManage }: TeamsSectionProps) => {
  const confirmarAcao = useConfirmarAcao();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [novoNome, setNovoNome] = useState("");
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [nomeEdicao, setNomeEdicao] = useState("");

  const timesQuery = useQuery({
    queryKey: ["teams", orgId],
    enabled: !!orgId,
    queryFn: async (): Promise<Time[]> => {
      const { data, error } = await db
        .from("teams")
        .select("id, name")
        .is("deleted_at", null)
        .order("name", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  const vinculosQuery = useQuery({
    queryKey: ["team-members", orgId],
    enabled: !!orgId,
    queryFn: async (): Promise<VinculoTime[]> => {
      const { data, error } = await db.from("team_members").select("team_id, user_id");
      if (error) throw error;
      return data ?? [];
    },
  });

  const invalida = () => {
    queryClient.invalidateQueries({ queryKey: ["teams", orgId] });
    queryClient.invalidateQueries({ queryKey: ["team-members", orgId] });
  };

  const criarTime = useMutation({
    mutationFn: async (nome: string) => {
      const { error } = await db.from("teams").insert({ name: nome.trim(), created_by: user!.id });
      if (error) throw error;
    },
    onSuccess: () => {
      setNovoNome("");
      invalida();
      toast({ title: "Time criado" });
    },
    onError: (e: Error) =>
      toast({
        title: "Não foi possível criar",
        description: e.message.includes("unique") ? "Já existe um time com esse nome." : e.message,
        variant: "destructive",
      }),
  });

  const renomearTime = useMutation({
    mutationFn: async ({ id, nome }: { id: string; nome: string }) => {
      const { error, data } = await db
        .from("teams")
        .update({ name: nome.trim() })
        .eq("id", id)
        .select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "Sem permissão para renomear este time.");
    },
    onSuccess: () => {
      setEditandoId(null);
      invalida();
      toast({ title: "Time renomeado" });
    },
    onError: (e: Error) => toast({ title: "Erro ao renomear", description: e.message, variant: "destructive" }),
  });

  const excluirTime = useMutation({
    mutationFn: async (id: string) => {
      // Soft delete: os membros e o histórico do time ficam no banco.
      const { error, data } = await db
        .from("teams")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", id)
        .select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "Sem permissão para excluir este time.");
    },
    onSuccess: () => {
      invalida();
      toast({ title: "Time excluído" });
    },
    onError: (e: Error) => toast({ title: "Erro ao excluir", description: e.message, variant: "destructive" }),
  });

  const adicionarMembro = useMutation({
    mutationFn: async ({ teamId, userId }: { teamId: string; userId: string }) => {
      const { error } = await db.from("team_members").insert({ team_id: teamId, user_id: userId });
      if (error) throw error;
    },
    onSuccess: () => {
      invalida();
      toast({ title: "Membro adicionado ao time" });
    },
    onError: (e: Error) => toast({ title: "Erro ao adicionar", description: e.message, variant: "destructive" }),
  });

  const removerMembro = useMutation({
    mutationFn: async ({ teamId, userId }: { teamId: string; userId: string }) => {
      const { error } = await db
        .from("team_members")
        .delete()
        .eq("team_id", teamId)
        .eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => {
      invalida();
      toast({ title: "Membro removido do time" });
    },
    onError: (e: Error) => toast({ title: "Erro ao remover", description: e.message, variant: "destructive" }),
  });

  const times = timesQuery.data ?? [];
  const vinculos = vinculosQuery.data;

  const membrosPorTime = useMemo(() => {
    const mapa = new Map<string, string[]>();
    for (const v of vinculos ?? []) {
      const atual = mapa.get(v.team_id) ?? [];
      atual.push(v.user_id);
      mapa.set(v.team_id, atual);
    }
    return mapa;
  }, [vinculos]);

  const membrosDisponiveis = (teamId: string) => {
    const dentro = new Set(membrosPorTime.get(teamId) ?? []);
    return membros.filter((m) => !dentro.has(m.user_id));
  };

  if (!orgId) return null;

  return (
    <div className="glass rounded-lg overflow-hidden">
      <div className="p-4 border-b border-border/40">
        <h3 className="font-semibold text-foreground text-sm flex items-center gap-2">
          <Users2 className="h-4 w-4 text-primary" />
          Times
        </h3>
        <p className="text-[11px] text-muted-foreground mt-1">
          Agrupe membros para compartilhar empresas e campanhas só com o time (visibilidade “time”).
        </p>
      </div>

      <div className="p-4 space-y-4">
        {canManage && (
          <div className="flex gap-2">
            <Input
              value={novoNome}
              onChange={(e) => setNovoNome(e.target.value)}
              placeholder="Nome do novo time (ex.: Contas-chave)"
              className="h-9 text-sm"
              maxLength={80}
            />
            <Button
              size="sm"
              className="h-9 gap-1.5"
              disabled={criarTime.isPending || novoNome.trim().length === 0}
              onClick={() => criarTime.mutate(novoNome)}
            >
              {criarTime.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              Criar
            </Button>
          </div>
        )}

        {timesQuery.isError && (
          <p className="text-xs text-destructive flex items-center gap-2">
            Não foi possível carregar os times: {(timesQuery.error as Error).message}
            <button type="button" className="underline" onClick={() => timesQuery.refetch()}>
              tentar de novo
            </button>
          </p>
        )}

        {timesQuery.isLoading && (
          <p className="text-xs text-muted-foreground flex items-center gap-2">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Carregando times…
          </p>
        )}

        {!timesQuery.isLoading && times.length === 0 && (
          <p className="text-xs text-muted-foreground">
            Nenhum time ainda. {canManage ? "Crie o primeiro acima." : "Peça a um gerente para criar."}
          </p>
        )}

        {times.map((time) => {
          const ids = membrosPorTime.get(time.id) ?? [];
          const disponiveis = membrosDisponiveis(time.id);
          const editando = editandoId === time.id;
          return (
            <div key={time.id} className="rounded-md border border-border/40 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                {editando ? (
                  <div className="flex items-center gap-2 flex-1">
                    <Input
                      value={nomeEdicao}
                      onChange={(e) => setNomeEdicao(e.target.value)}
                      className="h-8 text-sm"
                      maxLength={80}
                      autoFocus
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      disabled={renomearTime.isPending || nomeEdicao.trim().length === 0}
                      onClick={() => renomearTime.mutate({ id: time.id, nome: nomeEdicao })}
                      aria-label="Salvar nome do time"
                    >
                      <Check className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      onClick={() => setEditandoId(null)}
                      aria-label="Cancelar edição"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{time.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {ids.length} {ids.length === 1 ? "membro" : "membros"}
                      </p>
                    </div>
                    {canManage && (
                      <div className="flex items-center gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8"
                          onClick={() => {
                            setEditandoId(time.id);
                            setNomeEdicao(time.name);
                          }}
                          aria-label="Renomear time"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          disabled={excluirTime.isPending}
                          onClick={() =>
                            void confirmarAcao(
                              {
                                titulo: `Excluir o time "${time.name}"?`,
                                descricao: "O time some da lista e os membros deixam de fazer parte dele. As pessoas continuam na organização.",
                                rotulo: "Excluir time",
                              },
                              () => excluirTime.mutate(time.id),
                            )
                          }
                          aria-label="Excluir time"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {ids.map((userId) => (
                  <span
                    key={`${time.id}-${userId}`}
                    className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] text-foreground"
                  >
                    {nomeDoMembro(membros, userId)}
                    {canManage && (
                      <button
                        type="button"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => confirmarAcao(
                          {
                            titulo: `Remover ${nomeDoMembro(membros, userId)} do time "${time.name}"?`,
                            descricao: "A pessoa continua na organização; só deixa de fazer parte deste time.",
                            rotulo: "Remover do time",
                          },
                          () => removerMembro.mutate({ teamId: time.id, userId }),
                        )}
                        aria-label="Remover membro do time"
                      >
                        <UserMinus className="h-3 w-3" />
                      </button>
                    )}
                  </span>
                ))}
                {ids.length === 0 && (
                  <span className="text-[11px] text-muted-foreground">Nenhum membro no time.</span>
                )}
              </div>

              {canManage && disponiveis.length > 0 && (
                <Select
                  value=""
                  onValueChange={(userId) => adicionarMembro.mutate({ teamId: time.id, userId })}
                >
                  <SelectTrigger className="h-8 text-xs w-full sm:w-64">
                    <SelectValue placeholder={<span className="inline-flex items-center gap-1.5"><UserPlus className="h-3.5 w-3.5" /> Adicionar membro</span>} />
                  </SelectTrigger>
                  <SelectContent>
                    {disponiveis.map((m) => (
                      <SelectItem key={m.user_id} value={m.user_id}>
                        {m.profile?.full_name?.trim() || `${m.user_id.slice(0, 8)}…`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};