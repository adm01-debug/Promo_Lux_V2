import { useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { workflowApi } from "@/lib/api/workflows";
import { db } from "@/integrations/supabase/withOrg";
import { useAuth } from "@/contexts/auth-context";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { toast } from "@/lib/aviso";
import { proximoVencimento, type TaskRecurrence } from "@/lib/task-recurrence";
import { mensagemDeErroDeEtapa } from "@/lib/deal-stage-erros";
import { exigirLinhaGravada } from "@/lib/write-guard";
import { traduzirErroTecnico } from "@/lib/mensagensDeErro";
import type { TablesInsert } from "@/integrations/supabase/types";
import { useDemo } from "@/contexts/demo-context";
import { DEMO_DEALS, DEMO_DEAL_STAGES } from "@/lib/demoDeals";
import { DEMO_ACTIVITY_ID, DEMO_DEAL_ACTIVITIES } from "@/lib/demoDealModelo";

export interface DealStage {
  id: string;
  name: string;
  color: string;
  position: number;
  probability: number;
  type: "open" | "won" | "lost";
}

export interface Deal {
  id: string;
  stage_id: string;
  title: string;
  description: string | null;
  value: number | null;
  currency: string;
  company_id: string | null;
  stakeholder_id: string | null;
  expected_close_date: string | null;
  closed_at: string | null;
  lost_reason_id: string | null;
  lost_notes: string | null;
  priority: "low" | "medium" | "high";
  tags: string[] | null;
  position: number;
  created_at: string;
  updated_at: string;
  version: number;
}

export function useDealStages() {
  const { user } = useAuth();
  const { activeOrgId } = useActiveOrganization();
  const { isDemoMode } = useDemo();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["deal_stages", user?.id, activeOrgId, isDemoMode],
    enabled: isDemoMode || !!user,
    queryFn: async () => {
      if (isDemoMode) return DEMO_DEAL_STAGES;
      const { data, error } = await db
        .from("deal_stages")
        .select("*")
        .order("position", { ascending: true })
        .order("name", { ascending: true });
      if (error) throw error;
      return (data ?? []) as DealStage[];
    },
  });

  // Auto-seed default stages. Roda no máximo uma vez por montagem e por
  // (usuário, organização): o efeito depende do resultado da própria consulta
  // que ele invalida, então sem a marca ele dependeria da biblioteca manter a
  // identidade da lista vazia para não entrar em laço. A marca é posta antes da
  // chamada para que uma falha do banco também não repita a tentativa.
  const seedKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (isDemoMode) return;
    if (!user || query.isLoading || query.data === undefined) return;
    if (query.data.length > 0) return;
    const seedKey = `${user.id}:${activeOrgId ?? "sem-organizacao"}`;
    if (seedKeyRef.current === seedKey) return;
    seedKeyRef.current = seedKey;
    (async () => {
      const { error } = await supabase.rpc("create_default_deal_stages", { _user_id: user.id });
      if (error) {
        toast.error("Não foi possível criar as etapas padrão do funil", {
          description: traduzirErroTecnico(error),
        });
        return;
      }
      qc.invalidateQueries({ queryKey: ["deal_stages"] });
    })();
  }, [user, activeOrgId, isDemoMode, query.data, query.isLoading, qc]);

  const createStage = useMutation({
    mutationFn: async (input: Partial<DealStage> & { name: string }) => {
      // Etapa nova entra no fim do funil: maior posição + 1. Usar o tamanho da
      // lista repetiria a posição de quem já existe quando houver lacuna
      // (etapa removida no meio), empatando a ordem do kanban.
      const proximaPosicao = (query.data ?? []).reduce(
        (maior, etapa) => Math.max(maior, etapa.position),
        -1,
      ) + 1;
      const { data, error } = await db
        .from("deal_stages")
        .insert({
          name: input.name,
          color: input.color ?? "hsl(var(--primary))",
          position: input.position ?? proximaPosicao,
          probability: input.probability ?? 0,
          type: input.type ?? "open",
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["deal_stages"] });
      toast.success("Estágio criado");
    },
    onError: (e: Error) => toast.error("Erro ao criar estágio", { description: mensagemDeErroDeEtapa(e) }),
  });

  const updateStage = useMutation({
    mutationFn: async ({ id, ...patch }: Partial<DealStage> & { id: string }) => {
      const { data, error } = await db.from("deal_stages").update(patch).eq("id", id).select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "Você não tem permissão para alterar este estágio.");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["deal_stages"] }),
    onError: (e: Error) => toast.error("Erro ao atualizar estágio", { description: mensagemDeErroDeEtapa(e) }),
  });

  const deleteStage = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await db.from("deal_stages").delete().eq("id", id).select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "Você não tem permissão para remover este estágio.");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["deal_stages"] });
      toast.success("Estágio removido");
    },
    onError: (e: Error) => toast.error("Não foi possível remover", { description: mensagemDeErroDeEtapa(e) }),
  });

  return { ...query, createStage, updateStage, deleteStage };
}

export function useDeals() {
  const { user } = useAuth();
  const { activeOrgId } = useActiveOrganization();
  const { isDemoMode } = useDemo();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["deals", user?.id, activeOrgId, isDemoMode],
    // Etapa 110: o wrapper de organizacao recusa a leitura enquanto a org ativa
    // nao estiver resolvida (MissingOrgContextError). Sem esperar, a tela abria
    // em erro na primeira visita da sessao, antes de useMyOrganizations voltar.
    enabled: isDemoMode || (!!user && !!activeOrgId),
    queryFn: async () => {
      if (isDemoMode) return DEMO_DEALS;
      const { data, error } = await db
        .from("deals")
        .select("*")
        .order("position", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Deal[];
    },
  });

  const createDeal = useMutation({
    mutationFn: async (input: Partial<Deal> & { title: string; stage_id: string }) => {
      // Etapa 110 (G29-3): a criacao passa por `db` (wrapper de organizacao),
      // que injeta a organizacao ATIVA. Antes, sem informar a organizacao, o
      // valor padrao da coluna gravava a organizacao MAIS ANTIGA do usuario
      // (default_org_for_current_user) -- quem atende duas empresas criava o
      // negocio na errada.
      const { data, error } = await db
        .from("deals")
        .insert({
          title: input.title,
          stage_id: input.stage_id,
          description: input.description ?? null,
          value: input.value ?? 0,
          currency: input.currency ?? "BRL",
          company_id: input.company_id ?? null,
          stakeholder_id: input.stakeholder_id ?? null,
          expected_close_date: input.expected_close_date ?? null,
          priority: input.priority ?? "medium",
          tags: input.tags ?? [],
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      // A chave da lista inclui a organizacao ativa (linha da query acima):
      // invalidar sem ela deixava a lista da tela sem atualizar em quem tem
      // mais de uma empresa (etapa 110).
      qc.invalidateQueries({ queryKey: ["deals"] });
      toast.success("Negócio criado");
    },
    onError: (e: Error) => toast.error("Erro", { description: traduzirErroTecnico(e) }),
  });

  const updateDeal = useMutation({
    mutationFn: async ({ id, version, ...patch }: Partial<Deal> & { id: string; version?: number }) => {
      // Optimistic locking: quando `version` é fornecido, exigimos que a linha
      // ainda esteja nessa geração e incrementamos. Se ninguém casa, 0 linhas
      // voltam e disparamos StaleWriteError para o caller resolver via refetch.
      let query = db.from("deals").update(
        version !== undefined ? { ...patch, version: version + 1 } : patch,
      ).eq("id", id);
      if (version !== undefined) query = query.eq("version", version);
      const { data, error } = await query.select("id").maybeSingle();
      if (error) throw error;
      if (version !== undefined && !data) {
        const stale = new Error("STALE_WRITE") as Error & { code: string };
        stale.code = "STALE_WRITE";
        throw stale;
      }
      // Item E3: mudança de estágio é um dos gatilhos de workflow. Vai como
      // fire-and-forget — o salvamento do negócio não pode depender do motor.
      if (patch.stage_id) {
        const etapas = qc.getQueryData<DealStage[]>(["deal_stages", user?.id, activeOrgId]) ?? [];
        const etapa = etapas.find((st) => st.id === patch.stage_id);
        void workflowApi.emitirEvento("negocio_mudou_estagio", {
          deal_id: id,
          stage_id: patch.stage_id,
          stage_kind: etapa?.type ?? null,
        }).catch(() => undefined);
      }
    },
    onMutate: async ({ id, version: _v, ...patch }) => {
      await qc.cancelQueries({ queryKey: ["deals"] });
      const prev = qc.getQueryData<Deal[]>(["deals", user?.id, activeOrgId]);
      qc.setQueryData<Deal[]>(["deals", user?.id, activeOrgId], (old) =>
        (old ?? []).map((d) => (d.id === id ? { ...d, ...patch } as Deal : d)),
      );
      return { prev };
    },
    onError: (err, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(["deals", user?.id, activeOrgId], ctx.prev);
      const isStale = (err as { code?: string })?.code === "STALE_WRITE";
      toast.error(
        isStale ? "Este negócio foi atualizado por outra pessoa. Recarregando…" : "Erro ao atualizar negócio",
      );
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["deals"] }),
  });

  const deleteDeal = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db.from("deals").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["deals"] });
      toast.success("Negócio removido");
    },
    onError: (e: Error) => toast.error("Não foi possível remover o negócio", { description: traduzirErroTecnico(e) }),
  });

  return { ...query, createDeal, updateDeal, deleteDeal };
}

export interface DealActivity {
  id: string;
  deal_id: string;
  type: "note" | "call" | "email" | "meeting" | "stage_change" | "system" | "linkedin" | "conversation_intel";
  title: string;
  content: string | null;
  metadata: unknown;
  created_at: string;
}

export function useDealActivities(dealId: string | null) {
  const { user } = useAuth();
  const { isDemoMode } = useDemo();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["deal_activities", dealId, isDemoMode],
    enabled: !!dealId && (isDemoMode || !!user),
    queryFn: async () => {
      // Demonstracao sem login: historico de exemplo por negocio.
      if (isDemoMode) return DEMO_DEAL_ACTIVITIES[dealId!] ?? [];
      const { data, error } = await db
        .from("deal_activities")
        .select("*")
        .eq("deal_id", dealId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as DealActivity[];
    },
  });

  const addActivity = useMutation({
    mutationFn: async (input: { type: DealActivity["type"]; title: string; content?: string }) => {
      if (!dealId) throw new Error("No deal selected");
      // Sem organizacao gravada nao ha insert: a atividade vive so na sessao,
      // para o drawer da demonstracao continuar respondendo ao "Adicionar".
      if (isDemoMode) {
        qc.setQueryData<DealActivity[]>(["deal_activities", dealId, isDemoMode], (antigas) => [
          {
            id: DEMO_ACTIVITY_ID,
            deal_id: dealId,
            type: input.type,
            title: input.title,
            content: input.content ?? null,
            metadata: null,
            created_at: new Date().toISOString(),
          },
          ...(antigas ?? []),
        ]);
        return;
      }
      const { error } = await db.from("deal_activities").insert({
        deal_id: dealId,
        type: input.type,
        title: input.title,
        content: input.content ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      if (!isDemoMode) qc.invalidateQueries({ queryKey: ["deal_activities", dealId] });
      toast.success("Atividade adicionada");
    },
    onError: (e: Error) =>
      toast.error("Não foi possível adicionar a atividade", { description: traduzirErroTecnico(e) }),
  });

  return { ...query, addActivity };
}

export interface DealTask {
  id: string;
  deal_id: string | null;
  title: string;
  description: string | null;
  due_at: string | null;
  remind_at: string | null;
  completed: boolean;
  completed_at: string | null;
  priority: "low" | "medium" | "high";
  created_at: string;
  assigned_to: string | null;
  recurrence: TaskRecurrence;
  snoozed_until: string | null;
}

/**
 * G02-Q1 / E091 — Desfazer da exclusão de tarefa.
 *
 * `deal_tasks` não tem lixeira, então desfazer é reinserir a linha lida antes
 * do delete. Só os campos que a tela edita vão no insert: `id`, `created_at` e
 * `organization_id` são do banco. Um campo novo que apareça na tabela fica de
 * fora de propósito — copiar `select("*")` às cegas quebraria o insert quando a
 * coluna não for gravável.
 */
export const CAMPOS_RESTAURAVEIS_DA_TAREFA = [
  "deal_id",
  "title",
  "description",
  "due_at",
  "remind_at",
  "priority",
  "assigned_to",
  "recurrence",
  "completed",
  "completed_at",
  "snoozed_until",
] as const satisfies readonly (keyof DealTask)[];

export function tarefaParaReinserir(
  original: DealTask,
): TablesInsert<"deal_tasks"> {
  const linha: Record<string, unknown> = {};
  for (const campo of CAMPOS_RESTAURAVEIS_DA_TAREFA) {
    linha[campo] = original[campo] ?? null;
  }
  // `title` é NOT NULL no banco, então nunca vira `null`.
  linha.title = original.title;
  return linha as TablesInsert<"deal_tasks">;
}

export function useDealTasks(dealId?: string | null) {
  const { user } = useAuth();
  const { activeOrgId } = useActiveOrganization();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["deal_tasks", user?.id, dealId ?? "all", activeOrgId],
    enabled: !!user,
    queryFn: async () => {
      let q = db.from("deal_tasks").select("*").order("due_at", { ascending: true, nullsFirst: false });
      if (dealId) q = q.eq("deal_id", dealId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as DealTask[];
    },
  });

  const createTask = useMutation({
    mutationFn: async (input: Partial<DealTask> & { title: string }) => {
      const { error } = await db.from("deal_tasks").insert({
        deal_id: input.deal_id ?? dealId ?? null,
        title: input.title,
        description: input.description ?? null,
        due_at: input.due_at ?? null,
        remind_at: input.remind_at ?? null,
        priority: input.priority ?? "medium",
        assigned_to: input.assigned_to ?? null,
        recurrence: input.recurrence ?? "none",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["deal_tasks"] });
      toast.success("Tarefa criada");
    },
    onError: (e: Error) => toast.error("Não foi possível criar a tarefa", { description: traduzirErroTecnico(e) }),
  });

  const toggleTask = useMutation({
    mutationFn: async ({ id, completed, task }: { id: string; completed: boolean; task?: DealTask }) => {
      // Concluir uma tarefa recorrente precisa gerar a proxima ocorrencia; sem isso
      // "semanalmente" virava uma tarefa unica e o acompanhamento parava na 1a semana.
      const recorrencia = task?.recurrence ?? "none";
      const proximo = completed && task?.due_at
        ? proximoVencimento(new Date(task.due_at), recorrencia)
        : null;

      const { error } = await db
        .from("deal_tasks")
        .update({ completed, completed_at: completed ? new Date().toISOString() : null })
        .eq("id", id);
      if (error) throw error;

      if (proximo && task) {
        const { error: insErr } = await db.from("deal_tasks").insert({
          deal_id: task.deal_id,
          title: task.title,
          description: task.description,
          priority: task.priority,
          assigned_to: task.assigned_to,
          recurrence: task.recurrence,
          due_at: proximo.toISOString(),
          remind_at: task.remind_at
            ? new Date(new Date(task.remind_at).getTime() + (proximo.getTime() - new Date(task.due_at!).getTime())).toISOString()
            : null,
        });
        if (insErr) throw insErr;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["deal_tasks"] }),
    onError: (e: Error) =>
      toast.error("Não foi possível atualizar a tarefa", { description: traduzirErroTecnico(e) }),
  });

  // G02-Q1 — a tarefa do negócio era apagada de vez, diferente das outras
  // doze tabelas que vão para a lixeira. Aqui a exclusão continua definitiva,
  // mas o aviso oferece Desfazer, que recria a tarefa com os mesmos campos.
  const deleteTask = useMutation({
    mutationFn: async (id: string) => {
      // G02-Q1 / E091: guardar a linha antes de apagar para poder recriar no
      // "Desfazer". A tabela não tem coluna de lixeira, então o desfazer é um
      // insert com os mesmos campos.
      const { data: original, error: lerErro } = await db
        .from("deal_tasks")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (lerErro) throw lerErro;
      const { error } = await db.from("deal_tasks").delete().eq("id", id);
      if (error) throw error;
      return (original ?? null) as DealTask | null;
    },
    onSuccess: (original) => {
      qc.invalidateQueries({ queryKey: ["deal_tasks"] });
      if (!original) {
        toast.success("Tarefa removida");
        return;
      }
      toast.success("Tarefa removida", {
        description: original.title,
        duration: 8000,
        action: {
          label: "Desfazer",
          onClick: () => {
            return db
              .from("deal_tasks")
              .insert(tarefaParaReinserir(original))
              .then(({ error }) => {
                if (error) {
                  toast.error("Não foi possível desfazer", { description: traduzirErroTecnico(error) });
                  return;
                }
                qc.invalidateQueries({ queryKey: ["deal_tasks"] });
                toast.success("Tarefa restaurada");
              });
          },
        },
      });
    },
    onError: (e: Error) => toast.error("Não foi possível remover a tarefa", { description: traduzirErroTecnico(e) }),
  });

  const snoozeTask = useMutation({
    mutationFn: async ({ id, until }: { id: string; until: string | null }) => {
      const { error } = await db.from("deal_tasks").update({ snoozed_until: until }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ["deal_tasks"] });
      if (v.until) toast.success("Lembrete adiado");
    },
    onError: (e: Error) => toast.error("Não foi possível adiar o lembrete", { description: traduzirErroTecnico(e) }),
  });

  return { ...query, createTask, toggleTask, deleteTask, snoozeTask };
}