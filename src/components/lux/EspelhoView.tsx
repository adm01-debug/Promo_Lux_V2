import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Truck,
  Factory,
  Search,
  Loader2,
  RefreshCw,
  Building2,
  Users,
  Briefcase,
  AlertTriangle,
  CheckCircle2,
  MinusCircle,
} from "lucide-react";
import {
  useEspelhoEntidades,
  espelhoAindaNaoExiste,
  type ContatoEspelho,
} from "@/hooks/useEspelhoEntidades";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/lux/EmptyState";
import { cn } from "@/lib/utils";

type Aba = "fornecedores" | "transportadoras" | "contatos" | "colaboradores";

const ABAS: { id: Aba; label: string; icon: typeof Factory }[] = [
  { id: "fornecedores", label: "Fornecedores", icon: Factory },
  { id: "transportadoras", label: "Transportadoras", icon: Truck },
  { id: "contatos", label: "Contatos", icon: Users },
  { id: "colaboradores", label: "Colaboradores", icon: Briefcase },
];

const STATUS_LABEL: Record<string, string> = {
  ok: "Sincronizado",
  parcial: "Sincronizado com falhas",
  falha: "Falhou",
};

const STATUS_STYLE: Record<string, string> = {
  ok: "bg-emerald-500/15 text-emerald-500",
  parcial: "bg-amber-500/15 text-amber-500",
  falha: "bg-destructive/15 text-destructive",
};

const dataCurta = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("pt-BR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "nunca";

const cnpjFormatado = (cnpj: string | null) =>
  cnpj && cnpj.length === 14
    ? `${cnpj.slice(0, 2)}.${cnpj.slice(2, 5)}.${cnpj.slice(5, 8)}/${cnpj.slice(8, 12)}-${cnpj.slice(12)}`
    : cnpj;

export function EspelhoView() {
  const { data, isLoading, isError, error, refetch, isFetching, isAdmin } = useEspelhoEntidades();
  const [aba, setAba] = useState<Aba>("fornecedores");
  const [busca, setBusca] = useState("");

  const filtro = busca.trim().toLowerCase();

  const fornecedores = useMemo(() => {
    const rows = data?.fornecedores ?? [];
    if (!filtro) return rows;
    return rows.filter(
      (r) =>
        r.name.toLowerCase().includes(filtro) ||
        (r.trade_name ?? "").toLowerCase().includes(filtro) ||
        (r.cnpj ?? "").includes(filtro.replace(/\D/g, "")),
    );
  }, [data?.fornecedores, filtro]);

  const transportadoras = useMemo(() => {
    const rows = data?.transportadoras ?? [];
    if (!filtro) return rows;
    return rows.filter(
      (r) =>
        r.name.toLowerCase().includes(filtro) ||
        (r.trade_name ?? "").toLowerCase().includes(filtro) ||
        (r.cnpj ?? "").includes(filtro.replace(/\D/g, "")),
    );
  }, [data?.transportadoras, filtro]);

  const contatos = useMemo(() => {
    const rows = data?.contatos ?? [];
    if (!filtro) return rows;
    return rows.filter(
      (r) =>
        r.full_name.toLowerCase().includes(filtro) ||
        (r.email ?? "").toLowerCase().includes(filtro) ||
        (r.cargo ?? "").toLowerCase().includes(filtro),
    );
  }, [data?.contatos, filtro]);

  const colaboradores = useMemo(() => {
    const rows = data?.colaboradores ?? [];
    if (!filtro) return rows;
    return rows.filter(
      (r) =>
        r.full_name.toLowerCase().includes(filtro) ||
        (r.email ?? "").toLowerCase().includes(filtro) ||
        (r.cargo ?? "").toLowerCase().includes(filtro) ||
        (r.departamento ?? "").toLowerCase().includes(filtro),
    );
  }, [data?.colaboradores, filtro]);

  const contatosPorEmpresa = useMemo(() => {
    const mapa = new Map<string, ContatoEspelho[]>();
    for (const c of data?.contatos ?? []) {
      const lista = mapa.get(c.company_id) ?? [];
      lista.push(c);
      mapa.set(c.company_id, lista);
    }
    return mapa;
  }, [data?.contatos]);

  const naoExiste = espelhoAindaNaoExiste(error as { code?: string } | null);

  const cabecalho = (
    <div className="flex items-center gap-3">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Building2 className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-foreground">Fornecedores e Transportadoras</h1>
        <p className="text-sm text-muted-foreground">
          Cópia somente leitura do cadastro do Singu. A verdade é do Singu — aqui nada é editado.
        </p>
      </div>
      <Button
        variant="outline"
        size="icon"
        className="ml-auto h-9 w-9 shrink-0"
        onClick={() => refetch()}
        disabled={isFetching}
        aria-label="Recarregar os dados do espelho"
      >
        <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />
      </Button>
    </div>
  );

  if (!isAdmin) {
    return (
      <div className="space-y-6">
        {cabecalho}
        <EmptyState
          icon={AlertTriangle}
          title="Acesso restrito"
          description="O espelho de cadastro do Singu está liberado apenas para administradores da organização."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {cabecalho}

      {naoExiste ? (
        <EmptyState
          icon={AlertTriangle}
          title="Espelho ainda não criado"
          description="As tabelas do espelho ainda não existem neste ambiente. A migration do espelho precisa ser aplicada antes de a rotina de sincronização gravar qualquer linha."
        />
      ) : isError ? (
        <EmptyState
          icon={AlertTriangle}
          title="Não foi possível ler o espelho"
          description={
            (error as { message?: string } | null)?.message ??
            "O banco recusou a leitura. Tente recarregar."
          }
          actionLabel="Tentar novamente"
          onAction={() => refetch()}
        />
      ) : (
        <>
          {data?.origens?.length ? (
            <div className="glass-card rounded-2xl p-5">
              <h2 className="mb-3 text-sm font-semibold text-foreground">Última sincronização</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {data.origens.map((o) => (
                  <div key={o.key} className="flex items-start gap-3 rounded-xl border border-border/60 p-3">
                    {o.last_status === "ok" ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    ) : (
                      <MinusCircle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">{o.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {o.last_status ? STATUS_LABEL[o.last_status] ?? o.last_status : "nunca sincronizado"}
                        {o.last_rows !== null ? ` · ${o.last_rows} linha(s)` : ""} · {dataCurta(o.last_synced_at)}
                      </p>
                      {o.last_message ? (
                        <p className="mt-1 truncate text-xs text-destructive">{o.last_message}</p>
                      ) : null}
                    </div>
                    {o.last_status ? (
                      <Badge className={cn("ml-auto shrink-0 border-0", STATUS_STYLE[o.last_status])}>
                        {o.last_status}
                      </Badge>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex flex-wrap gap-2">
                {ABAS.map((b) => {
                  const Icon = b.icon;
                  const total =
                    b.id === "fornecedores"
                      ? data?.fornecedores.length ?? 0
                      : b.id === "transportadoras"
                        ? data?.transportadoras.length ?? 0
                        : b.id === "contatos"
                          ? data?.contatos.length ?? 0
                          : data?.colaboradores.length ?? 0;
                  return (
                    <Button
                      key={b.id}
                      variant={aba === b.id ? "default" : "outline"}
                      size="sm"
                      onClick={() => setAba(b.id)}
                    >
                      <Icon className="mr-1 h-4 w-4" />
                      {b.label}
                      <span className="ml-2 rounded-full bg-background/20 px-2 text-xs">{total}</span>
                    </Button>
                  );
                })}
              </div>
              <div className="relative sm:ml-auto sm:w-64">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="Buscar por nome, CNPJ, e-mail…"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                />
              </div>
            </div>

            {isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : aba === "fornecedores" ? (
              fornecedores.length === 0 ? (
                <EmptyState
                  icon={Factory}
                  title={filtro ? "Nenhum fornecedor encontrado" : "Nenhum fornecedor sincronizado"}
                  description={
                    filtro
                      ? "Nenhum fornecedor do espelho corresponde à busca."
                      : "Quando a rotina de sincronização rodar, os fornecedores do Singu aparecem aqui."
                  }
                />
              ) : (
                <div className="divide-y divide-border/60 rounded-xl border border-border/60">
                  {fornecedores.map((f, i) => (
                    <motion.div
                      key={f.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(i * 0.015, 0.3) }}
                      className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-foreground">{f.trade_name || f.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {[cnpjFormatado(f.cnpj), f.email, f.phone].filter(Boolean).join(" · ") ||
                            "sem dados de contato"}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {f.categoria ? (
                          <span className="text-xs text-muted-foreground">{f.categoria}</span>
                        ) : null}
                        {f.homologado ? (
                          <Badge className="border-0 bg-emerald-500/15 text-emerald-500">homologado</Badge>
                        ) : null}
                        {f.tem_integracao ? (
                          <Badge className="border-0 bg-primary/15 text-primary">integrado</Badge>
                        ) : null}
                        {typeof f.score_geral === "number" ? (
                          <Badge variant="outline">score {f.score_geral}</Badge>
                        ) : null}
                        <span className="text-xs text-muted-foreground">
                          {contatosPorEmpresa.get(f.id)?.length ?? 0} contato(s)
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )
            ) : aba === "transportadoras" ? (
              transportadoras.length === 0 ? (
                <EmptyState
                  icon={Truck}
                  title={filtro ? "Nenhuma transportadora encontrada" : "Nenhuma transportadora sincronizada"}
                  description={
                    filtro
                      ? "Nenhuma transportadora do espelho corresponde à busca."
                      : "Quando a rotina de sincronização rodar, as transportadoras do Singu aparecem aqui."
                  }
                />
              ) : (
                <div className="divide-y divide-border/60 rounded-xl border border-border/60">
                  {transportadoras.map((t, i) => (
                    <motion.div
                      key={t.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(i * 0.015, 0.3) }}
                      className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-foreground">{t.trade_name || t.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {[cnpjFormatado(t.cnpj), t.email, t.phone].filter(Boolean).join(" · ") ||
                            "sem dados de contato"}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {t.tipo_transporte ? (
                          <span className="text-xs text-muted-foreground">{t.tipo_transporte}</span>
                        ) : null}
                        {t.transportadora_validada ? (
                          <Badge className="border-0 bg-emerald-500/15 text-emerald-500">validada</Badge>
                        ) : null}
                        {t.homologado ? (
                          <Badge className="border-0 bg-primary/15 text-primary">homologada</Badge>
                        ) : null}
                        {typeof t.score_geral === "number" ? (
                          <Badge variant="outline">score {t.score_geral}</Badge>
                        ) : null}
                        <span className="text-xs text-muted-foreground">
                          {contatosPorEmpresa.get(t.id)?.length ?? 0} contato(s)
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )
            ) : aba === "contatos" ? (
              contatos.length === 0 ? (
              <EmptyState
                icon={Users}
                title={filtro ? "Nenhum contato encontrado" : "Nenhum contato sincronizado"}
                description={
                  filtro
                    ? "Nenhum contato do espelho corresponde à busca."
                    : "Contatos de fornecedor e de transportadora aparecem aqui depois da sincronização."
                }
              />
            ) : (
              <div className="divide-y divide-border/60 rounded-xl border border-border/60">
                {contatos.map((c, i) => (
                  <motion.div
                    key={c.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.015, 0.3) }}
                    className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-foreground">{c.full_name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {[c.cargo, c.departamento, c.email, c.phone].filter(Boolean).join(" · ") ||
                          "sem dados de contato"}
                      </p>
                    </div>
                    {c.entity_kind ? (
                      <Badge
                        variant="outline"
                        className={cn(
                          "shrink-0 border-0",
                          c.entity_kind === "fornecedor"
                            ? "bg-primary/15 text-primary"
                            : "bg-amber-500/15 text-amber-500",
                        )}
                      >
                        {c.entity_kind === "fornecedor" ? "fornecedor" : "transportadora"}
                      </Badge>
                    ) : null}
                  </motion.div>
                ))}
              </div>
              )
            ) : colaboradores.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title={filtro ? "Nenhum colaborador encontrado" : "Nenhum colaborador sincronizado"}
                description={
                  filtro
                    ? "Nenhum colaborador do espelho corresponde a busca."
                    : "Quando a rotina de sincronizacao do Departamento Pessoal rodar, os colaboradores aparecem aqui."
                }
              />
            ) : (
              <div className="divide-y divide-border/60 rounded-xl border border-border/60">
                {colaboradores.map((col, i) => (
                  <motion.div
                    key={col.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.015, 0.3) }}
                    className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-foreground">{col.full_name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {[col.cargo, col.departamento, col.email].filter(Boolean).join(" - ") ||
                          "sem dados adicionais"}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {col.status ? (
                        <Badge
                          className={cn(
                            "border-0",
                            col.status.toLowerCase() === "ativo"
                              ? "bg-emerald-500/15 text-emerald-500"
                              : "bg-muted text-muted-foreground",
                          )}
                        >
                          {col.status}
                        </Badge>
                      ) : null}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}

            <p className="text-right text-xs text-muted-foreground">
              {aba === "fornecedores"
                ? `${fornecedores.length} de ${data?.fornecedores.length ?? 0} fornecedor(es)`
                : aba === "transportadoras"
                  ? `${transportadoras.length} de ${data?.transportadoras.length ?? 0} transportadora(s)`
                  : aba === "contatos"
                    ? `${contatos.length} de ${data?.contatos.length ?? 0} contato(s)`
                    : `${colaboradores.length} de ${data?.colaboradores.length ?? 0} colaborador(es)`}
            </p>
          </div>
        </>
      )}
    </div>
  );
}