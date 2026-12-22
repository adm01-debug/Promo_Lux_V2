import {
  Bell,
  BellOff,
  BellRing,
  Loader2,
  Smartphone,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { usePushSubscription } from "@/hooks/usePushSubscription";
import { useConfirmarAcao } from "@/hooks/useConfirmarAcao";

/**
 * Ativa/desativa notificacoes Web Push neste aparelho e lista os aparelhos já
 * inscritos para o usuario. Nao ha envio manual aqui: quem dispara e a edge
 * `push-send` (eventos do sistema), entao o painel se limita ao que o usuario
 * controla — permissao, assinatura e remocao.
 */
export function PushNotificationsPanel() {
  const {
    suportado,
    estado,
    carregandoEstado,
    inscricoes,
    carregandoInscricoes,
    erroInscricoes,
    ativar,
    desativar,
    removerAparelho,
    enviarTeste,
    endpointCurto,
  } = usePushSubscription();
  const confirmarAcao = useConfirmarAcao();

  if (carregandoEstado) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Verificando notificações...
      </div>
    );
  }

  const ligado = estado === "ligado";
  const salvando = ativar.isPending || desativar.isPending;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <BellRing className="h-4 w-4" /> Notificações push
          </h3>
          <p className="text-sm text-muted-foreground">
            Receba alertas do LUX IA no computador ou celular mesmo com o
            sistema fechado — novas atribuições, tarefas vencendo e eventos de
            workflow.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">
            {ligado ? "Ativo" : "Desligado"}
          </span>
          <Switch
            checked={ligado}
            disabled={!suportado || salvando}
            onCheckedChange={(next) => {
              if (next) ativar.mutate();
              else desativar.mutate();
            }}
          />
        </div>
      </div>

      {!suportado && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 text-xs flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-foreground">Push não disponível</p>
            <p className="text-muted-foreground">
              Este navegador não suporta notificações push ou a chave VAPID
              pública não foi configurada no build. Instale o PWA e use Chrome,
              Edge ou Firefox atualizado.
            </p>
          </div>
        </div>
      )}

      {estado === "negado" && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs flex items-start gap-2">
          <BellOff className="h-4 w-4 text-destructive flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-foreground">
              Permissão bloqueada neste navegador
            </p>
            <p className="text-muted-foreground">
              Libere as notificações deste site nas configurações do navegador e
              recarregue a página para poder ativar.
            </p>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
            <Smartphone className="h-4 w-4" /> Aparelhos inscritos
          </h4>
          <Badge variant="secondary">{inscricoes.length}</Badge>
        </div>

        {ligado && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={enviarTeste.isPending}
              onClick={() => enviarTeste.mutate()}
            >
              {enviarTeste.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <BellRing className="h-4 w-4" />
              )}
              Enviar notificação de teste
            </Button>
          </div>
        )}
        {carregandoInscricoes ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando aparelhos...
          </div>
        ) : erroInscricoes ? (
          <p className="text-sm text-destructive">{erroInscricoes.message}</p>
        ) : inscricoes.length === 0 ? (
          <p className="text-sm text-muted-foreground flex items-center gap-2">
            <Bell className="h-4 w-4" /> Nenhum aparelho inscrito ainda.
          </p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {inscricoes.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {endpointCurto(item.endpoint)}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {item.user_agent ?? "Navegador não identificado"} · visto em{" "}
                    {new Date(item.last_seen_at).toLocaleString("pt-BR")}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Remover aparelho"
                  disabled={removerAparelho.isPending}
                  onClick={() =>
                    void confirmarAcao(
                      {
                        titulo: "Remover este aparelho?",
                        descricao: "O aparelho para de receber notificações até ser inscrito de novo.",
                        rotulo: "Remover aparelho",
                      },
                      () => removerAparelho.mutate(item.id),
                    )
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
