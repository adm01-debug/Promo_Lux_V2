import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Upload, Loader2, FileText, CheckCircle2, AlertTriangle, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { db, getActiveOrgId } from "@/integrations/supabase/withOrg";
import { supabase } from "@/integrations/supabase/client";
import { companySchema } from "@/lib/schemas/company";
import { registrarAviso } from "@/lib/registrarAviso";
import {
  COMPANY_IMPORT_FIELDS, decodeCsv, parseCsv, suggestMapping, type CompanyImportField,
} from "@/lib/csv-import";

interface ImportResult {
  inserted: number;
  skipped: number;
  invalid: number;
  errors: string[];
}

/** Arquivo lido, aguardando o passo "Conferir colunas". */
interface PendingImport {
  fileName: string;
  rows: string[][];
  mapping: (CompanyImportField | null)[];
}

const PAGE_SIZE = 1000;

/** Lê todas as empresas em páginas: o servidor limita as linhas por resposta. */
async function fetchExistingCompanies() {
  const all: { name: string; cnpj: string | null }[] = [];
  for (;;) {
    const { data, error } = await db
      .from("companies")
      .select("name, cnpj")
      .order("id")
      .range(all.length, all.length + PAGE_SIZE - 1);
    if (error) throw error;
    // Só a página vazia encerra: o teto do servidor pode ser menor que PAGE_SIZE.
    if (!data?.length) return all;
    all.push(...data);
  }
}

export const ImportCompaniesDialog = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [pending, setPending] = useState<PendingImport | null>(null);

  const { data: history } = useQuery({
    queryKey: ["bulk_imports-history"],
    enabled: open,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bulk_imports")
        .select("id,file_name,total_rows,inserted_count,skipped_count,invalid_count,created_at")
        .eq("entity", "companies")
        .order("created_at", { ascending: false })
        .limit(5);
      if (error) throw error;
      return (data ?? []) as Array<{
        id: string; file_name: string | null; total_rows: number;
        inserted_count: number; skipped_count: number; invalid_count: number; created_at: string;
      }>;
    },
  });

  const showError = (e: unknown) => {
    const message = e instanceof Error ? e.message : String(e);
    toast({ title: "Erro na importação", description: message, variant: "destructive" });
  };

  const handleFile = async (file: File) => {
    setResult(null);
    setPending(null);
    try {
      const rows = parseCsv(decodeCsv(await file.arrayBuffer()));
      if (rows.length < 2) throw new Error("CSV vazio ou sem linhas de dados.");
      setPending({ fileName: file.name, rows, mapping: suggestMapping(rows[0], rows.slice(1)) });
    } catch (e) {
      showError(e);
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  /** Troca o campo de uma coluna; um campo só pode vir de uma coluna. */
  const setColumnField = (column: number, field: CompanyImportField | null) => {
    setPending((p) => p && {
      ...p,
      mapping: p.mapping.map((current, i) => {
        if (i === column) return field;
        return current === field ? null : current;
      }),
    });
  };

  const handleImport = async ({ fileName, rows, mapping }: PendingImport) => {
    setImporting(true);
    try {
      const orgId = getActiveOrgId();
      if (!orgId) throw new Error("Nenhuma organização ativa.");

      // Empresas existentes para dedup (por CNPJ e por nome)
      const existing = await fetchExistingCompanies();
      const existingCnpj = new Set(existing.map((c) => c.cnpj?.replace(/\D/g, "")).filter(Boolean));
      const existingNames = new Set(existing.map((c) => c.name.trim().toLowerCase()));

      const toInsert: Record<string, unknown>[] = [];
      const seenInBatch = new Set<string>();
      const res: ImportResult = { inserted: 0, skipped: 0, invalid: 0, errors: [] };

      for (let r = 1; r < rows.length; r++) {
        const record: Record<string, string> = {};
        mapping.forEach((field, idx) => {
          if (field) record[field] = (rows[r][idx] ?? "").trim();
        });

        const parsed = companySchema.safeParse(record);
        if (!parsed.success) {
          res.invalid++;
          if (res.errors.length < 5) {
            res.errors.push(`Linha ${r + 1}: ${parsed.error.issues[0]?.message ?? "inválida"}`);
          }
          continue;
        }

        const cnpjKey = record.cnpj?.replace(/\D/g, "") || "";
        const nameKey = record.name.trim().toLowerCase();
        const dedupKey = cnpjKey || nameKey;
        if (
          (cnpjKey && existingCnpj.has(cnpjKey)) ||
          existingNames.has(nameKey) ||
          seenInBatch.has(dedupKey)
        ) {
          res.skipped++;
          continue;
        }
        seenInBatch.add(dedupKey);

        const clean = Object.fromEntries(
          Object.entries(parsed.data).filter(([, v]) => v !== "" && v !== undefined),
        );
        toInsert.push({ ...clean, source: "import" });
      }

      if (toInsert.length) {
        const { data: userData } = await supabase.auth.getUser();
        const userId = userData.user?.id;
        const withUser = toInsert.map((c) => ({ ...c, user_id: userId }));
        // Insere em lotes de 500
        for (let i = 0; i < withUser.length; i += 500) {
          const batch = withUser.slice(i, i + 500);
          const { error } = await db.from("companies").insert(batch as never);
          if (error) throw error;
          res.inserted += batch.length;
        }
      }

      // Trilha da importação: registra o que entrou, o que foi ignorado e os
      // motivos, para permitir auditar uma carga errada depois. Best-effort:
      // se o log falhar, os dados já foram gravados e não desfazemos a carga.
      try {
        const { data: userData } = await supabase.auth.getUser();
        const { error: logErr } = await supabase.from("bulk_imports").insert({
          user_id: userData.user?.id,
          organization_id: orgId,
          entity: "companies",
          file_name: fileName,
          total_rows: rows.length - 1,
          inserted_count: res.inserted,
          skipped_count: res.skipped,
          invalid_count: res.invalid,
          errors: res.errors,
        } as never);
        if (logErr) registrarAviso("ImportCompaniesDialog", "bulk_imports log falhou", logErr.message);
      } catch (logEx) {
        registrarAviso("ImportCompaniesDialog", "bulk_imports log falhou", logEx);
      }

      setPending(null);
      setResult(res);
      queryClient.invalidateQueries({ queryKey: ["companies-list"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      queryClient.invalidateQueries({ queryKey: ["bulk_imports-history"] });
      toast({
        title: "Importação concluída",
        description: `${res.inserted} adicionada(s), ${res.skipped} duplicada(s) ignorada(s), ${res.invalid} inválida(s).`,
      });
    } catch (e) {
      showError(e);
    } finally {
      setImporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setResult(null); if (!importing) setPending(null); } }}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 text-sm">
          <Upload className="h-4 w-4" /> Importar CSV
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Importar empresas via CSV</DialogTitle>
          <DialogDescription>
            O arquivo deve ter uma linha de cabeçalho e pode ser separado por vírgula, ponto e vírgula
            ou tabulação. Antes de gravar, você confere o campo de cada coluna.
            Duplicadas (por CNPJ ou nome) são ignoradas automaticamente.
          </DialogDescription>
        </DialogHeader>

        <input
          ref={fileRef}
          type="file"
          accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values"
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
        />

        {pending ? (
          <div className="space-y-2 py-2">
            <h3 className="text-sm font-medium">Conferir colunas</h3>
            <ul className="max-h-[40vh] space-y-2 overflow-y-auto pr-1">
              {pending.rows[0].map((column, i) => {
                const label = column.trim() || `Coluna ${i + 1}`;
                return (
                  <li key={i} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm">{label}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {pending.mapping[i] ? `Ex.: ${pending.rows[1][i] ?? ""}` : "não importada"}
                      </p>
                    </div>
                    <select
                      aria-label={`Campo da coluna ${label}`}
                      className="h-9 w-40 shrink-0 rounded-md border border-input bg-background px-2 text-sm"
                      value={pending.mapping[i] ?? ""}
                      disabled={importing}
                      onChange={(e) => setColumnField(i, (e.target.value || null) as CompanyImportField | null)}
                    >
                      <option value="">Ignorar</option>
                      {Object.entries(COMPANY_IMPORT_FIELDS).map(([value, text]) => (
                        <option key={value} value={value}>{text}</option>
                      ))}
                    </select>
                  </li>
                );
              })}
            </ul>
            {!pending.mapping.includes("name") && (
              <p className="text-xs text-warning">Escolha qual coluna é o nome da empresa.</p>
            )}
          </div>
        ) : result ? (
          <div className="space-y-2 py-2">
            <div className="flex items-center gap-2 text-sm text-success">
              <CheckCircle2 className="h-4 w-4" /> {result.inserted} empresa(s) importada(s)
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <FileText className="h-4 w-4" /> {result.skipped} duplicada(s) ignorada(s)
            </div>
            {result.invalid > 0 && (
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-warning">
                  <AlertTriangle className="h-4 w-4" /> {result.invalid} linha(s) inválida(s)
                </div>
                <ul className="text-xs text-muted-foreground pl-6 list-disc">
                  {result.errors.map((err, i) => <li key={i}>{err}</li>)}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div className="py-6 flex flex-col items-center gap-3 text-center">
            <Upload className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Selecione um arquivo .csv para importar.</p>
          </div>
        )}

        <DialogFooter>
          <Button
            variant={pending ? "outline" : "default"}
            onClick={() => fileRef.current?.click()}
            disabled={importing}
            className="gap-2"
          >
            <Upload className="h-4 w-4" />
            {pending ? "Trocar arquivo" : result ? "Importar outro arquivo" : "Escolher arquivo"}
          </Button>
          {pending && (
            <Button
              onClick={() => handleImport(pending)}
              disabled={importing || !pending.mapping.includes("name")}
              className="gap-2"
            >
              {importing && <Loader2 className="h-4 w-4 animate-spin" />}
              {importing ? "Importando..." : `Importar ${pending.rows.length - 1} linha(s)`}
            </Button>
          )}
        </DialogFooter>

        {!!(history ?? []).length && (
          <div className="border-t border-border/50 pt-3 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <History className="h-3.5 w-3.5" /> Importações recentes
            </div>
            {(history ?? []).map((h) => (
              <div key={h.id} className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="truncate">{h.file_name ?? "arquivo.csv"}</span>
                <span className="shrink-0 tabular-nums">
                  {h.inserted_count} ok · {h.skipped_count} dup · {h.invalid_count} inv
                  <span className="ml-2 text-muted-foreground">
                    {new Date(h.created_at).toLocaleDateString("pt-BR")}
                  </span>
                </span>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
