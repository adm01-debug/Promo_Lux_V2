import { useMemo, useState } from "react";
import {
  BarChart3,
  Copy,
  ExternalLink,
  Link2,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { useBiEmbedTokens, type BiEmbedToken } from "@/hooks/useBiEmbedTokens";
import { useConfirmarAcao } from "@/hooks/useConfirmarAcao";
import {
  RELATORIOS_BI,
  RELATORIO_PADRAO,
  snippetIframe,
  TITULOS_BI,
  type RelatorioBI,
} from "@/lib/bi-embed";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/lux/EmptyState";
import { toast } from "@/lib/aviso";

/**
 * BI embutido (gap F8) — aba em API & Webhooks.
 *
 * Gera um link publico de leitura por organizacao e mostra o `<iframe>` pronto
 * para o cliente colar no site dele. O token e exibido uma unica vez, na criacao.
 */
function origemDoApp(): string {
  const configurada = import.meta.env.VITE_APP_URL as string | undefined;
  return (configurada ?? window.location.origin).replace(/\/+$/, "");
}

function dataCurta(iso: string | null): string {
  if (!iso) return "nunca";
  return new Date(iso).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export function BiEmbedPanel() {
  const {
    data: tokens,
    isLoading,
    isError,
    createToken,
    setAtivo,
    deleteToken,
  } = useBiEmbedTokens();
  const confirmarAcao = useConfirmarAcao();
  const [nome, setNome] = useState("");
  const [relatorio, setRelatorio] = useState<RelatorioBI>(RELATORIO_PADRAO);
  const [recemCriado, setRecemCriado] = useState<{
    token: string;
    relatorios: string[];
  } | null>(null);

  const origem = useMemo(() => origemDoApp(), []);
  const snippet = recemCriado
    ? snippetIframe(origem, recemCriado.token, relatorio)
    : "";

  async function criar() {
    const limpo = nome.trim();
    if (limpo.length < 2) {
      toast.error("Dê um nome ao link", {
        description: "Ex.: Painel do site institucional.",
      });
      return;
    }
    const criado = await createToken
      .mutateAsync({ name: limpo, relatorios: [relatorio] })
      .catch(() => null);
    if (criado) {
      setRecemCriado({ token: criado.full, relatorios: criado.relatorios });
      setNome("");
    }
  }

  async function copiar(texto: string, aviso: string) {
    try {
      await navigator.clipboard.writeText(texto);
      toast.success(aviso);
    } catch {
      toast.error("Nao foi possivel copiar", {
        description: "Selecione o texto e copie manualmente.",
      });
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <BarChart3 className="h-4 w-4" aria-hidden /> Painel para embutir no
            site do cliente
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Gere um link somente-leitura com os numeros da sua organizacao e
            cole o iframe na pagina que quiser. O link nao exige login, so da
            leitura do painel escolhido e pode ser revogado a qualquer momento.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-[1fr_220px_auto] sm:items-end">
            <div className="space-y-1.5">
              <Label htmlFor="bi-nome">Nome do link</Label>
              <Input
                id="bi-nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Painel do site institucional"
                maxLength={80}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bi-relatorio">Painel</Label>
              <Select
                value={relatorio}
                onValueChange={(v) => setRelatorio(v as RelatorioBI)}
              >
                <SelectTrigger id="bi-relatorio">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RELATORIOS_BI.map((r) => (
                    <SelectItem key={r} value={r}>
                      {TITULOS_BI[r]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={criar}
              disabled={createToken.isPending}
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" aria-hidden /> Gerar link
            </Button>
          </div>

          {recemCriado && (
            <div className="space-y-2 rounded-lg border border-primary/30 bg-primary/5 p-3">
              <p className="text-sm font-medium text-foreground">
                Link criado — copie o iframe agora, o token nao aparece de novo.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  readOnly
                  value={snippet}
                  className="font-mono text-xs"
                  aria-label="Iframe do painel"
                />
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => copiar(snippet, "Iframe copiado")}
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden /> Iframe
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-1.5"
                    onClick={() =>
                      window.open(
                        `${origem}/embed/bi?t=${recemCriado.token}${relatorio === RELATORIO_PADRAO ? "" : `&r=${relatorio}`}`,
                        "_blank",
                        "noopener",
                      )
                    }
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden /> Abrir
                  </Button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Para trocar o painel depois, gere outro link: cada token fica
                preso ao painel escolhido.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Link2 className="h-4 w-4" aria-hidden /> Links gerados
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : isError ? (
            <p className="text-sm text-destructive">
              Nao foi possivel carregar os links.
            </p>
          ) : (tokens ?? []).length === 0 ? (
            <EmptyState
              icon={Link2}
              title="Nenhum link ainda"
              description="Gere o primeiro link acima para embutir o painel no site do cliente."
            />
          ) : (
            <ul className="divide-y divide-border">
              {(tokens ?? []).map((token: BiEmbedToken) => (
                <li
                  key={token.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-medium">
                        {token.name}
                      </span>
                      <Badge variant={token.active ? "secondary" : "outline"}>
                        {token.active ? "Ativo" : "Revogado"}
                      </Badge>
                      {(token.allowed_reports ?? []).map((r) => (
                        <Badge
                          key={r}
                          variant="outline"
                          className="text-[10px]"
                        >
                          {TITULOS_BI[r as RelatorioBI] ?? r}
                        </Badge>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      <code>{token.token_prefix}…</code> · {token.views}{" "}
                      visualizacao(oes) · ultimo uso{" "}
                      {dataCurta(token.last_used_at)}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      onClick={() => {
                        if (token.active) {
                          void confirmarAcao(
                            {
                              titulo: "Revogar este token de BI?",
                              descricao: `O token "${token.token_prefix}…" para de abrir os painéis. Dá para reativar depois.`,
                              rotulo: "Revogar token",
                            },
                            () => setAtivo.mutate({ id: token.id, active: false }),
                          );
                          return;
                        }
                        setAtivo.mutate({ id: token.id, active: true });
                      }}
                      disabled={setAtivo.isPending}
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                      {token.active ? "Revogar" : "Reativar"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-1.5 text-destructive"
                      onClick={() =>
                        void confirmarAcao(
                          {
                            titulo: "Excluir este token de BI?",
                            descricao: "Qualquer painel embutido com este token para de carregar na hora.",
                            rotulo: "Excluir token",
                          },
                          () => deleteToken.mutate(token.id),
                        )
                      }
                      disabled={deleteToken.isPending}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden /> Excluir
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
