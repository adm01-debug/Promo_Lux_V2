import { ShieldCheck } from "lucide-react";
import { VoltarAoApp } from "@/components/lux/VoltarAoApp";
import { DemoNotice } from "@/components/lux/DemoNotice";
import { useDemo } from "@/contexts/demo-context";
import { PapeisGlobaisCard } from "@/components/lux/admin/PapeisGlobaisCard";
import { NovidadesAdminCard } from "@/components/lux/admin/NovidadesAdminCard";
import { MfaDaPlataformaCard } from "@/components/lux/admin/MfaDaPlataformaCard";

/**
 * Administração da plataforma: papéis globais (`public.user_roles`), política
 * global de segundo fator (flag `require_admin_mfa`) e novidades do produto
 * (`public.changelog_entries`) — dados de plataforma que antes só mudavam por
 * SQL manual (A-112).
 *
 * O portão real é o banco: as cinco RPCs exigem
 * `has_role(auth.uid(), 'admin')`. `AdminRoute` só evita abrir a tela para quem
 * nem é admin do workspace.
 */
export default function AdminPlatform() {
  const { isDemoMode } = useDemo();

  if (isDemoMode) {
    return (
      <DemoNotice
        area="Administração da plataforma"
        onBack={() => window.location.assign("/")}
      />
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold">
            <ShieldCheck className="h-5 w-5" />
            Administração da plataforma
          </h1>
          <p className="text-sm text-muted-foreground">
            Papéis que valem em toda a plataforma e as novidades que todo usuário vê.
          </p>
        </div>
        <VoltarAoApp />
      </header>

      <PapeisGlobaisCard />
      <MfaDaPlataformaCard />
      <NovidadesAdminCard />
    </div>
  );
}
