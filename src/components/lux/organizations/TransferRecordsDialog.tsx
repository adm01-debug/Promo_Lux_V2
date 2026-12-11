import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRightLeft, Loader2 } from "lucide-react";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useReassignRecords, type Member } from "@/hooks/useOrganizations";

interface TransferRecordsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orgId: string | null;
  origem: { user_id: string; nome: string } | null;
  membros: Member[];
}

// A7: quando alguem sai do time, os registros ficam com o user_id antigo e
// desaparecem dos paineis do workspace. Esta tela move tudo para outro membro.
export const TransferRecordsDialog = ({
  open,
  onOpenChange,
  orgId,
  origem,
  membros,
}: TransferRecordsDialogProps) => {
  const [destino, setDestino] = useState<string>("");
  const reatribuir = useReassignRecords(orgId);

  const contagens = useQuery({
    queryKey: ["registros-do-membro", orgId, origem?.user_id],
    enabled: open && !!orgId && !!origem?.user_id,
    queryFn: async () => {
      const filtro = (tabela: "companies" | "deals" | "deal_tasks" | "deal_activities") =>
        supabase
          .from(tabela)
          .select("id", { count: "exact", head: true })
          .eq("organization_id", orgId!)
          .eq("user_id", origem!.user_id);
      const [empresas, negocios, tarefas, atividades] = await Promise.all([
        filtro("companies"),
        filtro("deals"),
        filtro("deal_tasks"),
        filtro("deal_activities"),
      ]);
      const erro = empresas.error ?? negocios.error ?? tarefas.error ?? atividades.error;
      if (erro) throw erro;
      return {
        empresas: empresas.count ?? 0,
        negocios: negocios.count ?? 0,
        tarefas: tarefas.count ?? 0,
        atividades: atividades.count ?? 0,
      };
    },
  });

  const destinos = membros.filter((m) => m.user_id !== origem?.user_id);
  const dados = contagens.data;
  const total = dados ? dados.empresas + dados.negocios + dados.tarefas + dados.atividades : 0;

  const handleTransferir = async () => {
    if (!origem || !destino) return;
    try {
      const resultado = await reatribuir.mutateAsync({ de: origem.user_id, para: destino });
      toast({
        title: "Registros transferidos",
        description: `${resultado.empresas} empresas, ${resultado.negocios} negocios, ${resultado.tarefas} tarefas e ${resultado.atividades} atividades agora sao do novo responsavel.`,
      });
      setDestino("");
      onOpenChange(false);
    } catch (e) {
      toast({ title: "Erro ao transferir", description: (e as Error).message, variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!reatribuir.isPending) onOpenChange(o); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowRightLeft className="h-4 w-4 text-primary" />
            Transferir registros
          </DialogTitle>
          <DialogDescription>
            Move empresas, negocios, tarefas e atividades de {origem?.nome ?? "um membro"} para outro membro
            do workspace. Util quando alguem sai do time e o historico nao pode ficar sem dono.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border border-border/40 bg-secondary/20 p-3 text-xs space-y-1">
            <p className="text-muted-foreground">Registros de {origem?.nome ?? "-"}:</p>
            {contagens.isLoading ? (
              <p className="text-muted-foreground">Contando...</p>
            ) : contagens.error ? (
              <p className="text-destructive">Nao foi possivel contar os registros.</p>
            ) : (
              <ul className="grid grid-cols-2 gap-x-4 gap-y-0.5">
                <li>Empresas: <span className="font-semibold text-foreground">{dados?.empresas ?? 0}</span></li>
                <li>Negocios: <span className="font-semibold text-foreground">{dados?.negocios ?? 0}</span></li>
                <li>Tarefas: <span className="font-semibold text-foreground">{dados?.tarefas ?? 0}</span></li>
                <li>Atividades: <span className="font-semibold text-foreground">{dados?.atividades ?? 0}</span></li>
              </ul>
            )}
          </div>

          <div className="space-y-2">
            <Label className="text-xs">Novo responsavel</Label>
            <Select value={destino} onValueChange={setDestino}>
              <SelectTrigger className="h-9"><SelectValue placeholder="Escolha um membro" /></SelectTrigger>
              <SelectContent>
                {destinos.map((m) => (
                  <SelectItem key={m.id} value={m.user_id}>
                    {m.profile?.full_name?.trim() || `${m.user_id.slice(0, 8)}…`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={reatribuir.isPending}>
            Cancelar
          </Button>
          <Button
            onClick={handleTransferir}
            disabled={!destino || total === 0 || reatribuir.isPending}
          >
            {reatribuir.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Transferir
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
