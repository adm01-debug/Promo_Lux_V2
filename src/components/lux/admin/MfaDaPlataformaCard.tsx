import { ShieldAlert } from "lucide-react";
import { toast } from "@/lib/aviso";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { DataError } from "@/components/lux/DataError";
import { useConfirm } from "@/hooks/confirm-context";
import { usePoliticaMfaDaPlataforma } from "@/hooks/usePoliticaMfaDaPlataforma";

/**
 * Segundo fator obrigatório para administradores da plataforma (feature flag
 * `require_admin_mfa`).
 *
 * O banco já tinha as duas pontas — `admin_mfa_policy` para ler e
 * `set_require_admin_mfa_flag` para gravar — e nenhuma tela chamava a de
 * escrita: ligar ou desligar a política só dava por SQL. Desligar aqui é o
 * caminho de volta do administrador que perdeu o aparelho, por isso o
 * interruptor fica onde o dono chega sozinho.
 *
 * Quem recusa é o banco: a RPC exige `has_role(auth.uid(), 'admin')`.
 */
export function MfaDaPlataformaCard() {
  const { politica, salvar } = usePoliticaMfaDaPlataforma();
  const confirmar = useConfirm();

  const ligada = politica.data?.enforced ?? false;

  const alternar = async (proximo: boolean) => {
    const ok = await confirmar({
      title: proximo
        ? "Exigir segundo fator de todos os administradores?"
        : "Desligar a exigência de segundo fator?",
      description: proximo
        ? "Todo administrador sem aplicativo autenticador cadastrado cai na tela de cadastro antes de usar o sistema. Para devolver o acesso a quem perdeu o aparelho, desligue a exigência aqui."
        : "Os administradores voltam a entrar sem segundo fator. Quem já cadastrou continua confirmando o código.",
      confirmLabel: proximo ? "Exigir" : "Desligar",
      variant: proximo ? "default" : "destructive",
    });
    if (!ok) return;
    try {
      await salvar.mutateAsync(proximo);
      toast.success(
        proximo
          ? "Segundo fator passou a ser exigido dos administradores."
          : "Exigência de segundo fator desligada.",
      );
    } catch (erro) {
      // A recusa vem do banco (42501) e não é instância de Error: o que importa
      // é mostrar a mensagem que ele devolveu, não uma genérica.
      const mensagem =
        (erro as { message?: string } | null)?.message ?? "erro desconhecido";
      toast.error(`Não foi possível alterar a política: ${mensagem}`);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4" />
          Segundo fator dos administradores
        </CardTitle>
        <CardDescription>
          Exige aplicativo autenticador cadastrado de quem tem papel de
          administrador na plataforma. Vale para toda a plataforma — a exigência
          por organização fica nas configurações da conta.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {politica.isLoading ? (
          <Skeleton className="h-10 w-full" />
        ) : politica.isError ? (
          <DataError
            message={
              politica.error?.message ??
              "Não foi possível ler a política de segundo fator."
            }
            onRetry={() => void politica.refetch()}
          />
        ) : (
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
              <Badge variant={ligada ? "default" : "secondary"}>
                {ligada ? "Exigido" : "Desligado"}
              </Badge>
              <p className="text-xs text-muted-foreground">
                {ligada
                  ? "Administrador sem segundo fator não entra até cadastrar."
                  : "Ninguém é obrigado a cadastrar segundo fator hoje."}
              </p>
            </div>
            <Switch
              checked={ligada}
              disabled={salvar.isPending}
              onCheckedChange={(proximo) => void alternar(proximo)}
              aria-label="Exigir segundo fator dos administradores da plataforma"
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
