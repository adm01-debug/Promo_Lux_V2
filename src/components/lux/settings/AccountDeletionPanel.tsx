import { useState } from "react";
import { AlertTriangle, Loader2, Trash2, Undo2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  DELETION_CONFIRMATION_PHRASE,
  useAccountDeletion,
  useDeletionDsarStatus,
  DSAR_STATUS_LABEL,
} from "@/hooks/useAccountDeletion";

const dateFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

function formatDate(value: string | null): string {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : dateFormat.format(parsed);
}

/**
 * Etapa 152 (achado G7-1): o direito de eliminação que `docs/LGPD.md` prometia
 * e o sistema não tinha.
 *
 * Abrir o pedido não apaga nada: inicia o prazo legal de 30 dias e registra um
 * pedido de esquecimento em cada organização do titular, que o administrador
 * atende pelo painel de pedidos LGPD. Enquanto está pendente, o próprio titular
 * cancela — por isso o fluxo é reversível.
 */
export function AccountDeletionPanel() {
  const { request, isLoading, isError, refetch, requestDeletion, cancelDeletion } =
    useAccountDeletion();
  const { data: andamentoPorOrg } = useDeletionDsarStatus(
    request?.status === "pending" || request?.status === "completed",
  );
  const [confirmation, setConfirmation] = useState("");
  const [reason, setReason] = useState("");
  const [open, setOpen] = useState(false);

  const frasePronta =
    confirmation.trim().toUpperCase() === DELETION_CONFIRMATION_PHRASE;
  const pendente = request?.status === "pending";

  const submit = () => {
    requestDeletion.mutate(
      { confirmation: confirmation.trim().toUpperCase(), reason },
      {
        onSuccess: () => {
          setConfirmation("");
          setReason("");
          setOpen(false);
        },
      },
    );
  };

  if (isLoading) {
    return (
      <p className="text-xs text-muted-foreground flex items-center gap-2">
        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
        Carregando situação da conta…
      </p>
    );
  }

  if (isError) {
    return (
      <div className="space-y-2">
        <p className="text-xs text-destructive">
          Não foi possível carregar a situação do seu pedido de eliminação.
        </p>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          Tentar novamente
        </Button>
      </div>
    );
  }

  if (pendente && request) {
    return (
      <div className="space-y-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="destructive" className="gap-1">
            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
            Eliminação em andamento
          </Badge>
          <span className="text-xs text-muted-foreground">
            Aberto em {formatDate(request.requestedAt)} · prazo até{" "}
            {formatDate(request.dueAt)} ({request.daysRemaining} dia(s) restante(s))
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          {request.organizationsNotified > 0
            ? `${request.organizationsPending} de ${request.organizationsNotified} organização(ões) ainda não atenderam o pedido. Vencido o prazo, a eliminação é executada automaticamente, sem depender de ninguém. Seus identificadores diretos (nome, e-mail, telefone) serão substituídos por tokens irreversíveis; o histórico de negócio e a trilha de auditoria exigida por lei permanecem.`
            : "Seu pedido está registrado. Como sua conta não pertence a nenhuma organização, a eliminação do seu perfil é executada automaticamente quando o prazo vencer."}
        </p>
        {andamentoPorOrg && andamentoPorOrg.length > 0 && (
          <div className="space-y-1">
            <p className="text-xs font-medium">Andamento por organização</p>
            <ul className="space-y-1">
              {andamentoPorOrg.map((linha) => (
                <li
                  key={linha.requestId}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <span className="text-muted-foreground">{linha.organizationName}</span>
                  <span className="flex items-center gap-2">
                    <Badge variant={linha.status === "completed" ? "secondary" : "outline"}>
                      {DSAR_STATUS_LABEL[linha.status] ?? linha.status}
                    </Badge>
                    {linha.status !== "completed" ? (
                      <span className="text-muted-foreground">
                        {linha.daysRemaining} dia(s)
                      </span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={() => cancelDeletion.mutate()}
          disabled={cancelDeletion.isPending}
        >
          {cancelDeletion.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Undo2 className="h-4 w-4" aria-hidden="true" />
          )}
          Cancelar pedido e manter minha conta
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-lg border border-border/40 p-4">
      {request?.status === "completed" && (
        <p className="text-xs text-muted-foreground">
          Pedido anterior concluído em {formatDate(request.completedAt)}.
        </p>
      )}
      {request?.status === "cancelled" && (
        <p className="text-xs text-muted-foreground">
          Pedido anterior cancelado em {formatDate(request.cancelledAt)}.
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        O pedido não apaga nada na hora: ele inicia o prazo legal de 30 dias e
        registra um pedido de esquecimento em cada organização da qual você
        participa. Enquanto estiver pendente, você pode cancelar. Vencidos os 30
        dias, a eliminação acontece automaticamente, sem depender de ninguém.
        Concluída a eliminação, nome, e-mail e telefone são substituídos por
        tokens irreversíveis e não há como desfazer.
      </p>

      <div className="space-y-1.5">
        <Label htmlFor="deletion-reason" className="text-xs">
          Motivo (opcional)
        </Label>
        <Textarea
          id="deletion-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Ajuda a registrar o pedido; não é obrigatório."
          rows={2}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="deletion-confirmation" className="text-xs">
          Para confirmar, digite{" "}
          <span className="font-mono font-semibold">{DELETION_CONFIRMATION_PHRASE}</span>
        </Label>
        <Input
          id="deletion-confirmation"
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
          placeholder={DELETION_CONFIRMATION_PHRASE}
          autoComplete="off"
        />
      </div>

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogTrigger asChild>
          <Button
            variant="destructive"
            size="sm"
            className="gap-2"
            disabled={!frasePronta || requestDeletion.isPending}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Excluir minha conta
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Abrir pedido de eliminação da sua conta?</AlertDialogTitle>
            <AlertDialogDescription>
              Isso inicia o prazo legal de 30 dias e avisa cada organização da
              qual você participa. Nada é apagado agora e você pode cancelar
              enquanto o pedido estiver pendente — depois de atendido, a
              substituição dos seus identificadores é irreversível.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                submit();
              }}
              disabled={requestDeletion.isPending}
            >
              {requestDeletion.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : null}
              Confirmar pedido
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
