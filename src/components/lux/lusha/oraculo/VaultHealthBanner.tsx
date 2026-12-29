import { CheckCircle2, ShieldAlert } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { useOraclePreflight } from "@/hooks/useOracleV2";

export function VaultHealthBanner({
  data,
  isLoading,
}: {
  data: ReturnType<typeof useOraclePreflight>["data"];
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div aria-live="polite" aria-busy="true">
        <Skeleton className="h-10 w-full rounded-lg" />
      </div>
    );
  }
  if (!data) return null;

  const problems = data.services.filter((s) => !s.ready);
  const allReady = data.all_ready ?? problems.length === 0;

  if (data.ok && allReady) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex items-center gap-2 rounded-lg border border-success/40 bg-success/10 px-3 py-2 text-xs text-success-text dark:text-success-text"
      >
        <CheckCircle2 className="h-4 w-4" />
        Vault de cookies OK: Lusha, LeadContact e LinkedIn prontos.
      </div>
    );
  }

  // Degradado: serviços bloqueantes prontos, apenas opcionais (LinkedIn) com falha.
  if (data.ok) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex items-start gap-3 rounded-lg border border-warning/50 bg-warning/10 px-4 py-3 text-sm text-warning-text dark:text-warning-text"
      >
        <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
        <div className="flex-1 space-y-1">
          <p className="font-semibold">
            Vault degradado — automação liberada, serviço opcional indisponível
          </p>
          <ul className="text-xs space-y-0.5">
            {problems.map((p) => (
              <li key={p.servico}>
                <strong>{p.servico}</strong>:{" "}
                {p.error ?? p.health_status ?? "unhealthy"}
                {p.expires_in_minutes !== null &&
                  ` (expira em ${p.expires_in_minutes} min)`}
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="flex items-start gap-3 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive"
    >
      <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
      <div className="flex-1 space-y-1">
        <p className="font-semibold">
          Vault com problemas — automação bloqueada
        </p>
        <ul className="text-xs space-y-0.5">
          {problems.map((p) => (
            <li key={p.servico}>
              <strong>{p.servico}</strong>:{" "}
              {p.error ?? p.health_status ?? "unhealthy"}
              {p.expires_in_minutes !== null &&
                ` (expira em ${p.expires_in_minutes} min)`}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
