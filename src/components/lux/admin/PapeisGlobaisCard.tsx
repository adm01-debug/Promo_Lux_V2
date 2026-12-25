import { useState } from "react";
import { RefreshCw, ShieldCheck, UserPlus, X } from "lucide-react";
import { toast } from "@/lib/aviso";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { DataError } from "@/components/lux/DataError";
import { useConfirm } from "@/hooks/confirm-context";
import {
  PAPEIS_GLOBAIS,
  ROTULO_DO_PAPEL,
  usePapeisGlobais,
  type PapelGlobal,
} from "@/hooks/usePapeisGlobais";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * A-112 — tela dos papéis da plataforma (`public.user_roles`).
 *
 * Quem recusa é o banco: as RPCs `SECURITY DEFINER` exigem
 * `has_role(auth.uid(), 'admin')`, barram revogar o próprio `admin` e barram
 * deixar a plataforma sem administrador. A tela mostra a mensagem que vier.
 */
export function PapeisGlobaisCard() {
  const {
    usuarios,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
    conceder,
    revogar,
    gravando,
  } = usePapeisGlobais();
  const confirmar = useConfirm();
  const [userId, setUserId] = useState("");
  const [papel, setPapel] = useState<PapelGlobal>("viewer");
  const [busca, setBusca] = useState("");

  const idValido = UUID.test(userId.trim());

  const filtrados = busca.trim()
    ? usuarios.filter((u) =>
        u.email.toLowerCase().includes(busca.trim().toLowerCase()),
      )
    : usuarios;

  const handleConceder = async () => {
    if (!idValido) return;
    try {
      await conceder({ userId: userId.trim(), papel });
      toast.success(`Papel ${ROTULO_DO_PAPEL[papel]} concedido.`);
      setUserId("");
    } catch (e) {
      toast.error("Não foi possível conceder o papel", {
        description: (e as Error).message,
      });
    }
  };

  const handleRevogar = async (
    alvo: { user_id: string; email: string },
    papelAlvo: PapelGlobal,
  ) => {
    const ok = await confirmar({
      title: `Revogar ${ROTULO_DO_PAPEL[papelAlvo]}?`,
      description: `${alvo.email} perde o papel ${ROTULO_DO_PAPEL[papelAlvo]} em toda a plataforma.`,
      confirmLabel: "Revogar papel",
      variant: "destructive",
    });
    if (!ok) return;
    try {
      await revogar({ userId: alvo.user_id, papel: papelAlvo });
      toast.success("Papel revogado.");
    } catch (e) {
      toast.error("Não foi possível revogar o papel", {
        description: (e as Error).message,
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4" />
              Papéis da plataforma
            </CardTitle>
            <CardDescription>
              Valem para toda a plataforma, acima do papel de cada workspace. Só
              administrador da plataforma pode mudar.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="gap-2 shrink-0"
            onClick={() => void refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
            Atualizar
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-1">
            <label className="text-xs text-muted-foreground" htmlFor="papel-user-id">
              ID do usuário
            </label>
            <Input
              id="papel-user-id"
              value={userId}
              placeholder="00000000-0000-0000-0000-000000000000"
              onChange={(e) => setUserId(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground" htmlFor="papel-role">
              Papel
            </label>
            <select
              id="papel-role"
              aria-label="Papel"
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm sm:w-40"
              value={papel}
              onChange={(e) => setPapel(e.target.value as PapelGlobal)}
            >
              {PAPEIS_GLOBAIS.map((p) => (
                <option key={p} value={p}>
                  {ROTULO_DO_PAPEL[p]}
                </option>
              ))}
            </select>
          </div>
          <Button
            className="gap-2"
            onClick={() => void handleConceder()}
            disabled={!idValido || gravando}
          >
            <UserPlus className="h-4 w-4" />
            Conceder
          </Button>
        </div>
        {userId.trim() && !idValido && (
          <p className="text-xs text-destructive">
            O ID precisa ser o UUID do usuário (aparece na lista abaixo).
          </p>
        )}

        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : isError ? (
          <DataError
            message={error?.message ?? "Não foi possível carregar os papéis."}
            onRetry={() => void refetch()}
          />
        ) : usuarios.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhum usuário tem papel de plataforma hoje.
          </p>
        ) : (
          <>
            <Input
              value={busca}
              placeholder="Filtrar por e-mail"
              aria-label="Filtrar por e-mail"
              onChange={(e) => setBusca(e.target.value)}
            />
            <ul className="divide-y rounded-md border">
              {filtrados.map((u) => (
                <li
                  key={u.user_id}
                  className="flex flex-wrap items-center justify-between gap-2 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{u.email}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {u.user_id}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {u.roles.map((r) => (
                      <Badge key={r} variant="secondary" className="gap-1">
                        {ROTULO_DO_PAPEL[r] ?? r}
                        <button
                          type="button"
                          aria-label={`Revogar ${ROTULO_DO_PAPEL[r] ?? r} de ${u.email}`}
                          className="rounded-full hover:text-destructive disabled:opacity-50"
                          disabled={gravando}
                          onClick={() => void handleRevogar(u, r)}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                </li>
              ))}
              {filtrados.length === 0 && (
                <li className="p-3 text-sm text-muted-foreground">
                  Nenhum e-mail com esse filtro.
                </li>
              )}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}
