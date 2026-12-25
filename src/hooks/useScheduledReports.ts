import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { useAuth } from "@/contexts/auth-context";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { toast } from "@/lib/aviso";
import { traduzirErroTecnico } from "@/lib/mensagensDeErro";

export type ReportMetric = "conversion" | "enrichment" | "pipeline" | "campaigns";
export type ReportFrequency = "daily" | "weekly" | "monthly";

export interface ScheduledReport {
  id: string;
  name: string;
  metric: ReportMetric;
  frequency: ReportFrequency;
  day_of_week: number | null;
  day_of_month: number | null;
  hour_utc: number;
  recipients: string[];
  active: boolean;
  last_sent_at: string | null;
  created_at: string;
}

export interface ReportRun {
  id: string;
  report_id: string;
  status: "pending" | "sent" | "failed" | "skipped";
  recipients_count: number;
  error_message: string | null;
  created_at: string;
}

export interface ReportInput {
  name: string;
  metric: ReportMetric;
  frequency: ReportFrequency;
  day_of_week: number | null;
  day_of_month: number | null;
  hour_utc: number;
  recipients: string[];
}

const SELECT = "id,name,metric,frequency,day_of_week,day_of_month,hour_utc,recipients,active,last_sent_at,created_at";

// O PostgREST devolve sucesso com zero linhas quando a RLS (ou o filtro de
// organizacao do `withOrg`) barra o UPDATE. Sem conferir a contagem, a tela
// anunciava "salvo" para um agendamento que continuava igual.
function exigirLinhaGravada(linhas: { id: string }[] | null, mensagem: string): void {
  if (!linhas?.length) throw new Error(mensagem);
}

export function useScheduledReports() {
  const { user } = useAuth();
  const { activeOrgId } = useActiveOrganization();
  const qc = useQueryClient();
  const key = ["scheduled_reports", user?.id, activeOrgId];

  const query = useQuery({
    queryKey: key,
    enabled: !!user && !!activeOrgId,
    queryFn: async () => {
      const { data, error } = await db
        .from("scheduled_reports")
        .select(SELECT)
        .is("deleted_at", null)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ScheduledReport[];
    },
  });

  const runs = useQuery({
    queryKey: ["scheduled_report_runs", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await db
        .from("scheduled_report_runs")
        .select("id,report_id,status,recipients_count,error_message,created_at")
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return (data ?? []) as ReportRun[];
    },
  });

  const create = useMutation({
    mutationFn: async (input: ReportInput) => {
      const { error } = await db.from("scheduled_reports").insert(input as never);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: key });
      toast.success("Relatório agendado criado");
    },
    onError: (e: Error) => toast.error("Erro ao criar relatório", { description: traduzirErroTecnico(e) }),
  });

  const update = useMutation({
    // `active` vem de quem chama: editar um relatorio pausado nao pode
    // reativa-lo sem o usuario pedir (o formulario mandava `active: true` fixo).
    mutationFn: async (input: ReportInput & { id: string; active: boolean }) => {
      const { id, ...rest } = input;
      const { data, error } = await db
        .from("scheduled_reports")
        .update(rest as never)
        .eq("id", id)
        .select("id");
      if (error) throw error;
      exigirLinhaGravada(data as { id: string }[] | null, "O agendamento não foi atualizado.");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: key });
      toast.success("Relatório atualizado");
    },
    onError: (e: Error) => toast.error("Erro ao atualizar", { description: traduzirErroTecnico(e) }),
  });

  const toggleActive = useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      const { data, error } = await db
        .from("scheduled_reports")
        .update({ active })
        .eq("id", id)
        .select("id");
      if (error) throw error;
      exigirLinhaGravada(data as { id: string }[] | null, "O agendamento não foi alterado.");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    onError: (e: Error) => toast.error("Erro ao alterar status", { description: traduzirErroTecnico(e) }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      // Soft delete: preserva o histórico de envios para auditoria.
      const { data, error } = await db
        .from("scheduled_reports")
        .update({ deleted_at: new Date().toISOString(), active: false })
        .eq("id", id)
        .select("id");
      if (error) throw error;
      exigirLinhaGravada(data as { id: string }[] | null, "O agendamento não foi excluído.");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: key });
      toast.success("Relatório excluído");
    },
    onError: (e: Error) => toast.error("Erro ao excluir", { description: traduzirErroTecnico(e) }),
  });

  // Disparo manual: a edge function aceita o JWT do usuario com `report_id` e
  // confere que ele e o dono. A reserva por periodo continua valendo, entao um
  // segundo clique no mesmo periodo volta como `skipped` em vez de reenviar.
  const sendNow = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.functions.invoke("send-scheduled-reports", {
        body: { report_id: id },
      });
      if (error) throw error;
      return data as { status?: string; detail?: string | null };
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: key });
      qc.invalidateQueries({ queryKey: ["scheduled_report_runs", user?.id] });
      if (res?.status === "sent") toast.success("Relatório enviado");
      else if (res?.status === "skipped") toast.info("Nada a enviar", { description: res.detail ?? undefined });
      else toast.error("Falha no envio", { description: res?.detail ?? undefined });
    },
    onError: (e: Error) => toast.error("Erro ao enviar agora", { description: traduzirErroTecnico(e) }),
  });

  return { ...query, runs, create, update, toggleActive, remove, sendNow };
}