import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import { toast } from "@/lib/aviso";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { usePermissions } from "@/hooks/usePermissions";
import { useOrgMfaPolicy } from "@/hooks/useOrgMfaPolicy";

/**
 * H3 — segundo fator obrigatório por organização.
 *
 * A política global (`require_admin_mfa`) alcança só quem é admin da
 * plataforma. Aqui o administrador da organização decide que *todos* os
 * membros da conta dele precisam de TOTP, sem depender de quem opera o LUX.
 * Entra desligada; quem perde o aparelho conta com o admin da própria org
 * para desligar a exigência e devolver o acesso.
 */
export function OrgMfaPolicyPanel() {
  const { activeOrgId, activeOrg } = useActiveOrganization();
  const { isAdmin } = usePermissions();
  const queryClient = useQueryClient();
  const orgMfa = useOrgMfaPolicy();
  const [otimista, setOtimista] = useState<boolean | null>(null);

  const enforced = otimista ?? orgMfa.data?.policy.enforced ?? false;
  const nomeDaOrg = activeOrg?.organizations?.name ?? "esta organização";

  const salvar = useMutation({
    mutationFn: async (proximo: boolean) => {
      const { error } = await supabase.rpc("set_org_mfa_required", {
        p_org_id: activeOrgId as string,
        p_required: proximo,
      });
      if (error) throw error;
    },
    onSuccess: (_data, proximo) => {
      setOtimista(proximo);
      toast.success(
        proximo
          ? "Exigência de segundo fator ligada para a organização."
          : "Exigência de segundo fator desligada para a organização.",
      );
      queryClient.invalidateQueries({ queryKey: ["org-mfa-policy", activeOrgId] });
    },
    onError: (erro: Error) => {
      setOtimista(null);
      toast.error(`Não foi possível alterar a exigência: ${erro.message}`);
    },
  });

  if (!activeOrgId) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h3 className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <ShieldAlert className="h-4 w-4" /> Segundo fator obrigatório
          </h3>
          <p className="text-sm text-muted-foreground">
            Exige que todos os membros de {nomeDaOrg} cadastrem um aplicativo autenticador antes de usar
            o sistema. Desligado por padrão. Quem já tem fator cadastrado passa a confirmar o código ao
            entrar; quem ainda não tem cai na tela de cadastro.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{enforced ? "Ativo" : "Desligado"}</span>
          <Switch
            checked={enforced}
            onCheckedChange={(proximo) => {
              setOtimista(proximo);
              salvar.mutate(proximo);
            }}
            disabled={!isAdmin || salvar.isPending || orgMfa.isLoading}
            aria-label="Exigir segundo fator para todos os membros"
          />
        </div>
      </div>

      {!isAdmin ? (
        <p className="text-xs text-muted-foreground">
          Apenas o administrador da organização pode alterar esta exigência.
        </p>
      ) : null}

      {orgMfa.isError ? (
        <p className="text-xs text-destructive">Não foi possível ler a política atual da organização.</p>
      ) : null}

      {salvar.isPending ? (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-3 w-3 animate-spin" /> Salvando...
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border/20 bg-secondary/20 p-3">
        <Badge variant={enforced ? "default" : "secondary"} className="gap-1">
          {enforced ? <ShieldCheck className="h-3 w-3" /> : <ShieldAlert className="h-3 w-3" />}
          {enforced ? "Exigência ligada" : "Sem exigência"}
        </Badge>
        <span className="text-xs text-muted-foreground">
          Recuperação de acesso: um administrador da organização pode desligar esta exigência a qualquer
          momento, sem perder dados das contas.
        </span>
      </div>
    </div>
  );
}