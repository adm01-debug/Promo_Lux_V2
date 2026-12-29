import { Building2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { CopyIdButton } from "@/components/lux/lusha/oraculo/CopyIdButton";

export function PushResultSummary({
  result,
}: {
  result: {
    summary: {
      sent: number;
      duplicates: number;
      errors: number;
      sem_dado: number;
    };
    correlation_id: string;
  };
}) {
  const { sent, duplicates, errors, sem_dado } = result.summary;
  const items: Array<{ label: string; value: number; className: string }> = [
    {
      label: "No funil",
      value: sent,
      className: "text-success-text dark:text-success-text",
    },
    {
      label: "Já existiam",
      value: duplicates,
      className: "text-muted-foreground",
    },
    {
      label: "Sem email/telefone",
      value: sem_dado,
      className: "text-warning-text dark:text-warning-text",
    },
    { label: "Erros", value: errors, className: "text-destructive" },
  ];
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Building2 className="h-4 w-4 text-primary" />
          Resultado do último envio ao funil
        </CardTitle>
        <div className="flex items-center gap-2 text-[10px] font-mono text-muted-foreground">
          <span className="shrink-0">correlation_id:</span>
          <span className="break-all text-foreground">
            {result.correlation_id}
          </span>
          <CopyIdButton value={result.correlation_id} />
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {items.map((it) => (
            <div
              key={it.label}
              className="rounded-md border px-2 py-1.5 text-center"
            >
              <p
                className={cn(
                  "text-lg font-semibold tabular-nums",
                  it.className,
                )}
              >
                {it.value}
              </p>
              <p className="text-[10px] text-muted-foreground">{it.label}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
