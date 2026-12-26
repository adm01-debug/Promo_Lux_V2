import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ShieldAlert } from "lucide-react";
import { EmptyState } from "@/components/lux/EmptyState";
import { useAuth } from "@/contexts/auth-context";
import { supabase } from "@/integrations/supabase/client";

/**
 * Monta o conteúdo só para o administrador da plataforma (`public.user_roles`),
 * o mesmo critério de `assert_service_or_platform_admin()` e das policies das
 * tabelas de infraestrutura — ser admin da organização não basta. Quem recusa é
 * o banco; aqui só se evita erro cru ou tela vazia parecendo "tudo certo".
 */
export function SoAdminDaPlataforma({
  area,
  children,
}: {
  area: string;
  children: ReactNode;
}) {
  const { user } = useAuth();
  const { data, error, isLoading } = useQuery({
    queryKey: ["admin-da-plataforma", user?.id],
    enabled: !!user?.id,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", {
        _user_id: user!.id,
        _role: "admin",
      });
      if (error) throw error;
      return data === true;
    },
  });

  if (data) return <>{children}</>;
  if (isLoading) {
    return (
      <p role="status" className="p-4 text-sm text-muted-foreground">
        Conferindo permissão…
      </p>
    );
  }
  if (error) {
    return (
      <p role="alert" className="p-4 text-sm text-destructive">
        Não foi possível conferir sua permissão: {error.message}
      </p>
    );
  }
  return (
    <EmptyState
      icon={ShieldAlert}
      title="Só para o administrador da plataforma"
      description={`${area} vale para a instalação inteira, de todas as empresas. Se precisar, peça ao dono da conta.`}
    />
  );
}
