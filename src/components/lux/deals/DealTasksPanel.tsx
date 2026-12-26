import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Trash2, Plus, Bell, Calendar as CalIcon, Repeat, User, AlarmClock, CalendarPlus, CalendarSync } from "lucide-react";
import { format, isPast, isToday } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useDealTasks } from "@/hooks/useDeals";
import { useOrgMembers } from "@/hooks/useOrganizations";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { useAuth } from "@/contexts/auth-context";
import { useConfirm } from "@/hooks/confirm-context";
import { cn } from "@/lib/utils";
import { TASK_RECURRENCE_LABEL, type TaskRecurrence } from "@/lib/task-recurrence";
import { baixarIcs } from "@/lib/ical";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface Props { dealId?: string | null; }

const DIAS_SONECA = [1, 3, 7];

export function DealTasksPanel({ dealId }: Props) {
  const { data: tasks = [], createTask, toggleTask, deleteTask, restoreTask, snoozeTask } = useDealTasks(dealId);
  const { activeOrgId } = useActiveOrganization();
  const { data: members = [] } = useOrgMembers(activeOrgId);
  const { user } = useAuth();
  const confirm = useConfirm();
  const [title, setTitle] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [remindAt, setRemindAt] = useState("");
  const [assignedTo, setAssignedTo] = useState<string>("");
  // Tarefa que esta com a sincronizacao de agenda rodando (spinner no botao).
  const [sincronizandoAgenda, setSincronizandoAgenda] = useState<Record<string, boolean>>({});
  const [recurrence, setRecurrence] = useState<TaskRecurrence>("none");

  // Nome legivel do responsavel: perfil quando a RLS permite, senao o id curto.
  const nomeResponsavel = useMemo(() => {
    const byId = new Map(members.map((m) => [m.user_id, m.profile?.full_name ?? null]));
    return (id: string | null) => {
      if (!id) return null;
      if (id === user?.id) return "Eu";
      return byId.get(id) ?? "Membro " + id.slice(0, 6);
    };
  }, [members, user?.id]);

  const submit = async () => {
    if (!title.trim()) return;
    await createTask.mutateAsync({
      title: title.trim(),
      due_at: dueAt ? new Date(dueAt).toISOString() : null,
      remind_at: remindAt ? new Date(remindAt).toISOString() : null,
      deal_id: dealId ?? null,
      assigned_to: assignedTo || null,
      recurrence,
    });
    setTitle(""); setDueAt(""); setRemindAt(""); setAssignedTo(""); setRecurrence("none");
  };

  return (
    <div className="space-y-3">
      <div className="space-y-2 p-3 rounded-lg border border-border/40 glass">
        <Input placeholder="Nova tarefa..." value={title} onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()} />
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] text-muted-foreground flex items-center gap-1">
              <CalIcon className="h-3 w-3" /> Vencimento
            </label>
            <Input type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} />
          </div>
          <div>
            <label className="text-[10px] text-muted-foreground flex items-center gap-1">
              <Bell className="h-3 w-3" /> Lembrete
            </label>
            <Input type="datetime-local" value={remindAt} onChange={(e) => setRemindAt(e.target.value)} />
          </div>
          <div>
            <label className="text-[10px] text-muted-foreground flex items-center gap-1">
              <User className="h-3 w-3" /> Responsável
            </label>
            <Select value={assignedTo || "__eu"} onValueChange={(v) => setAssignedTo(v === "__eu" ? "" : v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__eu">Eu</SelectItem>
                {members.filter((m) => m.user_id !== user?.id).map((m) => (
                  <SelectItem key={m.user_id} value={m.user_id}>
                    {m.profile?.full_name ?? "Membro " + m.user_id.slice(0, 6)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-[10px] text-muted-foreground flex items-center gap-1">
              <Repeat className="h-3 w-3" /> Repetição
            </label>
            <Select value={recurrence} onValueChange={(v) => setRecurrence(v as TaskRecurrence)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(TASK_RECURRENCE_LABEL) as TaskRecurrence[]).map((r) => (
                  <SelectItem key={r} value={r}>{TASK_RECURRENCE_LABEL[r]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button size="sm" onClick={submit} disabled={!title.trim() || createTask.isPending} className="w-full">
          <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar tarefa
        </Button>
      </div>

      <div className="space-y-1.5">
        {tasks.map((t) => {
          const overdue = !t.completed && t.due_at && isPast(new Date(t.due_at)) && !isToday(new Date(t.due_at));
          const adiadoAte = t.snoozed_until && new Date(t.snoozed_until) > new Date() ? t.snoozed_until : null;
          const responsavel = nomeResponsavel(t.assigned_to);
          return (
            <div key={t.id}
              className={cn(
                "flex items-start gap-2 p-2.5 rounded-lg border transition-colors",
                t.completed ? "opacity-50 border-border/20" : "border-border/40",
                overdue && "border-destructive/40 bg-destructive/5"
              )}>
              <Checkbox checked={t.completed} onCheckedChange={(c) => toggleTask.mutate({ id: t.id, completed: !!c, task: t })} className="mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className={cn("text-sm", t.completed && "line-through text-muted-foreground")}>{t.title}</p>
                <div className="flex flex-wrap items-center gap-2 mt-1 text-[10px] text-muted-foreground">
                  {t.due_at && (
                    <span className={cn("flex items-center gap-1", overdue && "text-destructive")}>
                      <CalIcon className="h-2.5 w-2.5" />
                      {format(new Date(t.due_at), "dd MMM HH:mm", { locale: ptBR })}
                    </span>
                  )}
                  {t.remind_at && (
                    <span className="flex items-center gap-1">
                      <Bell className="h-2.5 w-2.5" />
                      {format(new Date(t.remind_at), "dd MMM HH:mm", { locale: ptBR })}
                    </span>
                  )}
                  {responsavel && (
                    <Badge variant="secondary" className="text-[9px] px-1.5 py-0 h-4">{responsavel}</Badge>
                  )}
                  {t.recurrence !== "none" && (
                    <span className="flex items-center gap-1">
                      <Repeat className="h-2.5 w-2.5" />
                      {TASK_RECURRENCE_LABEL[t.recurrence]}
                    </span>
                  )}
                  {adiadoAte && (
                    <span className="flex items-center gap-1 text-warning-text dark:text-warning-text">
                      <AlarmClock className="h-2.5 w-2.5" />
                      adiado até {format(new Date(adiadoAte), "dd MMM HH:mm", { locale: ptBR })}
                    </span>
                  )}
                </div>
              </div>
              {!t.completed && (t.remind_at || adiadoAte) && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="icon" variant="ghost" aria-label={`Adiar lembrete: ${t.title}`} className="h-6 w-6">
                      <AlarmClock className="h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {DIAS_SONECA.map((dias) => (
                      <DropdownMenuItem key={dias} onSelect={() => snoozeTask.mutate({
                        id: t.id,
                        until: new Date(Date.now() + dias * 24 * 60 * 60 * 1000).toISOString(),
                      })}>
                        Adiar {dias} dia{dias > 1 ? "s" : ""}
                      </DropdownMenuItem>
                    ))}
                    {adiadoAte && (
                      <DropdownMenuItem onSelect={() => snoozeTask.mutate({ id: t.id, until: null })}>
                        Reativar lembrete
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
              {t.due_at && !t.completed && (
                <>
                  <Button
                    size="icon" variant="ghost"
                    aria-label={`Sincronizar com a agenda: ${t.title}`}
                    title="Sincronizar com Google Calendar / Outlook"
                    onClick={async () => {
                      setSincronizandoAgenda((s) => ({ ...s, [t.id]: true }));
                      try {
                        const { data: resp, error } = await supabase.functions.invoke<{
                          error?: string;
                          resultados?: Array<{ erro?: string } | { contas?: Array<{ erro?: string }> }>;
                        }>("calendar-sync", { body: { action: "both", task_id: t.id } });
                        if (error) {
                          const ctx = (error as { context?: Response }).context;
                          const body = ctx ? await ctx.json().catch(() => null) : null;
                          throw new Error((body as { error?: string } | null)?.error ?? error.message);
                        }
                        if (resp?.error) throw new Error(resp.error);
                        const falhas = (resp?.resultados ?? [])
                          .flatMap((r) => ("contas" in r ? (r.contas ?? []) : [r]))
                          .map((r) => ("erro" in r ? r.erro : undefined))
                          .filter(Boolean);
                        if (falhas.length) throw new Error(falhas[0] as string);
                        toast({
                          title: "Agenda sincronizada",
                          description: "A tarefa e o evento agora estão iguais nos dois lados.",
                        });
                      } catch (e) {
                        toast({
                          title: "Não foi possível sincronizar a agenda",
                          description: e instanceof Error ? e.message : String(e),
                          variant: "destructive",
                        });
                      } finally {
                        setSincronizandoAgenda((s) => ({ ...s, [t.id]: false }));
                      }
                    }}
                    disabled={sincronizandoAgenda[t.id]}
                    className="h-6 w-6"
                  >
                    <CalendarSync className={cn("h-3 w-3", sincronizandoAgenda[t.id] && "animate-spin")} />
                  </Button>
                  <Button
                    size="icon" variant="ghost"
                    aria-label={`Adicionar ao calendário: ${t.title}`}
                    title="Baixar arquivo .ics"
                    onClick={() => baixarIcs({
                      uid: `deal-task-${t.id}`,
                      inicio: new Date(t.due_at as string),
                      titulo: t.title,
                      descricao: t.description ?? null,
                      alarmeMinutosAntes: t.remind_at
                        ? Math.max(
                            1,
                            Math.round(
                              (new Date(t.due_at as string).getTime() - new Date(t.remind_at).getTime()) / 60000,
                            ),
                          )
                        : null,
                    })}
                    className="h-6 w-6"
                  >
                    <CalendarPlus className="h-3 w-3" />
                  </Button>
                </>
              )}
              <Button
                size="icon" variant="ghost"
                aria-label={`Excluir tarefa: ${t.title}`}
                onClick={async () => {
                  const ok = await confirm({
                    title: "Excluir esta tarefa?",
                    description: `"${t.title}" será removida permanentemente.`,
                    confirmLabel: "Excluir",
                    variant: "destructive",
                  });
                  if (!ok) return;
                  deleteTask.mutate(t.id, {
                    onSuccess: () =>
                      toast.success("Tarefa removida", {
                        action: { label: "Desfazer", onClick: () => restoreTask.mutate(t) },
                      }),
                  });
                }}
                className="h-6 w-6"
              >
                <Trash2 className="h-3 w-3 text-destructive" />
              </Button>
            </div>
          );
        })}
        {tasks.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-4">Nenhuma tarefa</p>
        )}
      </div>
    </div>
  );
}
