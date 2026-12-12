import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Building2, RefreshCw, Search, ShieldAlert } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { DemoNotice } from "@/components/lux/DemoNotice";
import { useDemo } from "@/contexts/demo-context";

interface AdminCompany {
  id: string;
  name: string;
  sector: string | null;
  location: string | null;
  ipc_score: number | null;
  enriched: boolean | null;
  starred: boolean | null;
  organization_id: string | null;
  created_at: string;
}

interface AdminOrganization {
  id: string;
  name: string;
}

interface AdminResponse {
  total: number;
  count: number;
  companies: AdminCompany[];
  organizations?: AdminOrganization[];
}

function rotuloDaOrg(id: string | null, rotulos: Map<string, string>): string {
  if (!id) return "—";
  return rotulos.get(id) ?? id.slice(0, 8);
}

export default function AdminCompaniesView() {
  const { isDemoMode } = useDemo();
  const [search, setSearch] = useState("");

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery<AdminResponse>({
    queryKey: ["admin-companies", search, isDemoMode],
    // A demonstração não tem sessão: chamar a function só devolveria 401 e a tela
    // exibiria "Acesso restrito" — o aviso de demonstração explica a ausência de dados.
    enabled: !isDemoMode,
    // 401/403 não melhora com retentativa; sem isso a tela espera 3 retries antes do aviso.
    retry: (falhas, err) => !/Forbidden|401|403/.test(String(err)) && falhas < 3,
    queryFn: async () => {
      const params = new URLSearchParams({ limit: "500" });
      if (search.trim()) params.set("q", search.trim());
      // functions.invoke anexa o JWT da sessão; a function valida JWT + papel admin.
      const { data: payload, error: fnErr } = await supabase.functions.invoke(
        `admin-list-companies?${params}`,
        { method: "GET" }
      );
      if (fnErr) {
        const status = (fnErr as { context?: { status?: number } }).context?.status;
        throw new Error(status === 401 || status === 403 ? "Forbidden" : fnErr.message);
      }
      return payload as AdminResponse;
    },
  });

  if (isError && /Forbidden|401|403/.test(String(error))) {
    return (
      <div className="p-8 max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-amber-500" />
              Acesso restrito
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>Esta visão lista as empresas das organizações em que você é <code className="px-1 py-0.5 rounded bg-muted">admin</code>.</p>
            <p>Peça a um administrador para conceder o papel ao seu usuário.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const rotulos = new Map((data?.organizations ?? []).map((o) => [o.id, o.name]));

  const byOrg = (data?.companies ?? []).reduce<Record<string, number>>((acc, c) => {
    const k = c.organization_id ?? "null";
    acc[k] = (acc[k] ?? 0) + 1;
    return acc;
  }, {});

  if (isDemoMode) {
    return <DemoNotice area="Empresas (administração)" onBack={() => window.location.assign("/")} />;
  }

  return (
    <div className="p-6 space-y-4 max-w-7xl mx-auto">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <Building2 className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-semibold">Companies — Visão Admin</h1>
          <Badge variant="outline" className="ml-2">escopo das suas organizações</Badge>
        </div>
        <button
          onClick={() => refetch()}
          disabled={isFetching || isDemoMode}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border bg-background hover:bg-muted text-sm disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          Atualizar
        </button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nome, setor ou cidade…"
                className="pl-9"
              />
            </div>
            <div className="text-sm text-muted-foreground">
              {data ? <><strong>{data.total}</strong> no total · <strong>{data.count}</strong> retornadas</> : isDemoMode ? "—" : "…"}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading && (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          )}
          {isError && (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm">
              <strong>Erro:</strong> {(error as Error).message}
            </div>
          )}
          {data && data.companies.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b text-muted-foreground">
                  <tr>
                    <th className="text-left py-2 px-3 font-medium">Nome</th>
                    <th className="text-left py-2 px-3 font-medium">Setor</th>
                    <th className="text-left py-2 px-3 font-medium">Cidade</th>
                    <th className="text-right py-2 px-3 font-medium">IPC</th>
                    <th className="text-center py-2 px-3 font-medium">★</th>
                    <th className="text-center py-2 px-3 font-medium">Enriched</th>
                    <th className="text-left py-2 px-3 font-medium">Org</th>
                  </tr>
                </thead>
                <tbody>
                  {data.companies.map((c) => (
                    <tr key={c.id} className="border-b hover:bg-muted/40">
                      <td className="py-2 px-3 font-medium">{c.name}</td>
                      <td className="py-2 px-3 text-muted-foreground">{c.sector ?? "—"}</td>
                      <td className="py-2 px-3 text-muted-foreground">{c.location ?? "—"}</td>
                      <td className="py-2 px-3 text-right tabular-nums">{c.ipc_score ?? "—"}</td>
                      <td className="py-2 px-3 text-center">{c.starred ? "★" : ""}</td>
                      <td className="py-2 px-3 text-center">{c.enriched ? "✓" : ""}</td>
                      <td className="py-2 px-3">
                        <Badge variant="secondary" className="font-mono text-xs">
                          {rotuloDaOrg(c.organization_id, rotulos)}
                          {byOrg[c.organization_id ?? "null"] > 1 && (
                            <span className="ml-1 opacity-60">×{byOrg[c.organization_id ?? "null"]}</span>
                          )}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {isDemoMode && (
            <p className="text-sm text-muted-foreground py-8 text-center">
              Esta visão usa os dados da sua conta. Crie uma conta para listar as empresas das suas organizações.
            </p>
          )}
          {!isDemoMode && data && data.companies.length === 0 && (
            <p className="text-sm text-muted-foreground py-8 text-center">Nenhuma company encontrada.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
