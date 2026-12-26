<<<<<<< HEAD
import { Loader2, ExternalLink } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { StatusBadge } from "@/components/lux/lusha/StatusBadge";
import type { LushaContact, SearchResponse } from "@/components/lux/lusha/types";

interface ResultadosDaBuscaTabProps {
=======
import { ExternalLink, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/lux/lusha/StatusBadge";
import type { LushaContact, SearchResponse } from "@/components/lux/lusha/types";

type Props = {
>>>>>>> 97ed288f1 (refactor(lusha): extrai busca, resultados e notificacoes da view do Oráculo)
  lastResult: SearchResponse | null;
  activeSessionId: string | null;
  loadingContacts: boolean;
  contacts: LushaContact[];
<<<<<<< HEAD
}

/** Aba "Resultados (Lusha pago)" — a tabela de decisores da última busca. */
export function ResultadosDaBuscaTab({
  lastResult,
  activeSessionId,
  loadingContacts,
  contacts,
}: ResultadosDaBuscaTabProps) {
  return (
    <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-base">
          {lastResult
            ? `Decisores de ${lastResult.company_resolved}`
            : activeSessionId
              ? "Decisores da última sessão"
              : "Nenhuma busca ainda"}
        </CardTitle>
        {lastResult?.departments_skipped && lastResult.departments_skipped.length > 0 && (
          <CardDescription className="text-warning-text">
            Departamentos não mapeados: {lastResult.departments_skipped.join(", ")}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent>
        {loadingContacts ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" />
            Carregando contatos...
          </div>
        ) : contacts.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground text-sm">
            Execute uma busca para ver decisores aqui.
          </div>
        ) : (
          <div className="rounded-lg border border-border/50 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Cargo</TableHead>
                  <TableHead>Departamento</TableHead>
                  <TableHead>LinkedIn</TableHead>
                  <TableHead className="text-right">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {contacts.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.full_name}</TableCell>
                    <TableCell className="text-muted-foreground">{c.job_title ?? "—"}</TableCell>
                    <TableCell>
                      {c.department_pt ? (
                        <Badge variant="outline" className="border-border/50">
                          {c.department_pt}
                        </Badge>
                      ) : "—"}
                    </TableCell>
                    <TableCell>
                      {c.linkedin_url ? (
                        <a
                          href={c.linkedin_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline text-sm"
                        >
                          Perfil <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-muted-foreground text-sm">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <StatusBadge status={c.enrichment_status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
=======
};

/** Aba "Resultados (Lusha pago)": contatos já enriquecidos da sessão. */
export const ResultadosDaBuscaTab = ({ lastResult, activeSessionId, loadingContacts, contacts }: Props) => (
      <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-base">
            {lastResult
              ? `Decisores de ${lastResult.company_resolved}`
              : activeSessionId
                ? "Decisores da última sessão"
                : "Nenhuma busca ainda"}
          </CardTitle>
          {lastResult?.departments_skipped && lastResult.departments_skipped.length > 0 && (
            <CardDescription className="text-warning-text">
              Departamentos não mapeados: {lastResult.departments_skipped.join(", ")}
            </CardDescription>
          )}
        </CardHeader>
        <CardContent>
          {loadingContacts ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin mr-2" />
              Carregando contatos...
            </div>
          ) : contacts.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground text-sm">
              Execute uma busca para ver decisores aqui.
            </div>
          ) : (
            <div className="rounded-lg border border-border/50 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Cargo</TableHead>
                    <TableHead>Departamento</TableHead>
                    <TableHead>LinkedIn</TableHead>
                    <TableHead className="text-right">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {contacts.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">{c.full_name}</TableCell>
                      <TableCell className="text-muted-foreground">{c.job_title ?? "—"}</TableCell>
                      <TableCell>
                        {c.department_pt ? (
                          <Badge variant="outline" className="border-border/50">
                            {c.department_pt}
                          </Badge>
                        ) : "—"}
                      </TableCell>
                      <TableCell>
                        {c.linkedin_url ? (
                          <a
                            href={c.linkedin_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-primary hover:underline text-sm"
                          >
                            Perfil <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="text-muted-foreground text-sm">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <StatusBadge status={c.enrichment_status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
);
>>>>>>> 97ed288f1 (refactor(lusha): extrai busca, resultados e notificacoes da view do Oráculo)
