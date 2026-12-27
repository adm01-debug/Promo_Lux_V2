import { useState } from "react";
import { Megaphone, Pencil, RefreshCw, Save, Trash2, X } from "lucide-react";
import { toast } from "@/lib/aviso";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { DataError } from "@/components/lux/DataError";
import { useConfirm } from "@/hooks/confirm-context";
import { CATEGORY_LABEL, type ChangelogEntry } from "@/hooks/useChangelog";
import {
  CATEGORIAS_DE_NOVIDADE,
  useNovidadesAdmin,
  type CategoriaDeNovidade,
} from "@/hooks/useNovidadesAdmin";

interface Formulario {
  slug: string;
  title: string;
  body: string;
  category: CategoriaDeNovidade;
  version: string;
}

const VAZIO: Formulario = {
  slug: "",
  title: "",
  body: "",
  category: "feature",
  version: "",
};

const dataLegivel = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { dateStyle: "short" });

/**
 * A-112 — editor das novidades do produto (`public.changelog_entries`), o que o
 * sino mostra para todo mundo. Antes só entrava por INSERT manual no banco.
 *
 * O `slug` é a chave: salvar de novo com o mesmo `slug` reescreve a novidade
 * (upsert dentro de `admin_salvar_novidade`), e é assim que se corrige um texto
 * já publicado sem criar duplicata.
 */
export function NovidadesAdminCard() {
  const {
    novidades,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
    salvar,
    apagar,
    gravando,
  } = useNovidadesAdmin();
  const confirmar = useConfirm();
  const [form, setForm] = useState<Formulario>(VAZIO);
  const [editando, setEditando] = useState<string | null>(null);

  const preenchido = !!form.slug.trim() && !!form.title.trim();

  const editar = (n: ChangelogEntry) => {
    setEditando(n.slug);
    setForm({
      slug: n.slug,
      title: n.title,
      body: n.body ?? "",
      category: n.category,
      version: n.version ?? "",
    });
  };

  const limpar = () => {
    setEditando(null);
    setForm(VAZIO);
  };

  const handleSalvar = async () => {
    if (!preenchido) return;
    try {
      await salvar({
        slug: form.slug.trim(),
        title: form.title.trim(),
        body: form.body,
        category: form.category,
        version: form.version.trim() || null,
        // Sem data escolhida o banco publica com `now()`; ao reescrever uma
        // novidade existente mantemos a data original para não reordenar o sino.
        published_at:
          novidades.find((n) => n.slug === form.slug.trim())?.published_at ?? null,
      });
      toast.success(editando ? "Novidade atualizada." : "Novidade publicada.");
      limpar();
    } catch (e) {
      toast.error("Não foi possível salvar a novidade", {
        description: (e as Error).message,
      });
    }
  };

  const handleApagar = async (n: ChangelogEntry) => {
    const ok = await confirmar({
      title: "Apagar esta novidade?",
      description: `"${n.title}" some do sino de novidades de todos os usuários. Não há desfazer.`,
      confirmLabel: "Apagar novidade",
      variant: "destructive",
    });
    if (!ok) return;
    try {
      await apagar(n.id);
      toast.success("Novidade apagada.");
      if (editando === n.slug) limpar();
    } catch (e) {
      toast.error("Não foi possível apagar a novidade", {
        description: (e as Error).message,
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Megaphone className="h-4 w-4" />
              Novidades do produto
            </CardTitle>
            <CardDescription>
              O que aparece no sino de novidades para todos os usuários.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="gap-2 shrink-0"
            onClick={() => void refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
            Atualizar
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3 rounded-md border p-3">
          <p className="text-xs font-medium text-muted-foreground">
            {editando ? `Editando "${editando}"` : "Nova novidade"}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground" htmlFor="novidade-slug">
                Identificador (slug)
              </label>
              <Input
                id="novidade-slug"
                value={form.slug}
                placeholder="mapa-de-empresas"
                disabled={!!editando}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground" htmlFor="novidade-title">
                Título
              </label>
              <Input
                id="novidade-title"
                value={form.title}
                placeholder="Mapa de empresas"
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground" htmlFor="novidade-category">
                Categoria
              </label>
              <select
                id="novidade-category"
                aria-label="Categoria"
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as CategoriaDeNovidade })
                }
              >
                {CATEGORIAS_DE_NOVIDADE.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABEL[c]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground" htmlFor="novidade-version">
                Versão (opcional)
              </label>
              <Input
                id="novidade-version"
                value={form.version}
                placeholder="2.14.0"
                onChange={(e) => setForm({ ...form, version: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground" htmlFor="novidade-body">
              Texto
            </label>
            <Textarea
              id="novidade-body"
              value={form.body}
              rows={3}
              placeholder="O que mudou, em uma ou duas frases."
              onChange={(e) => setForm({ ...form, body: e.target.value })}
            />
          </div>
          <div className="flex gap-2">
            <Button
              className="gap-2"
              onClick={() => void handleSalvar()}
              disabled={!preenchido || gravando}
            >
              <Save className="h-4 w-4" />
              {editando ? "Salvar alterações" : "Publicar"}
            </Button>
            {editando && (
              <Button variant="ghost" className="gap-2" onClick={limpar}>
                <X className="h-4 w-4" />
                Cancelar edição
              </Button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : isError ? (
          <DataError
            message={error?.message ?? "Não foi possível carregar as novidades."}
            onRetry={() => void refetch()}
          />
        ) : novidades.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhuma novidade publicada ainda.
          </p>
        ) : (
          <ul className="divide-y rounded-md border">
            {novidades.map((n) => (
              <li
                key={n.id}
                className="flex flex-wrap items-center justify-between gap-2 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{n.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {n.slug} · {dataLegivel(n.published_at)}
                    {n.version ? ` · v${n.version}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Badge variant="secondary">{CATEGORY_LABEL[n.category]}</Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Editar ${n.title}`}
                    onClick={() => editar(n)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Apagar ${n.title}`}
                    disabled={gravando}
                    onClick={() => void handleApagar(n)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
