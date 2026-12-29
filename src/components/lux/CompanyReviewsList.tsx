import { useState } from "react";
import { Star, ExternalLink, MessageSquare, Loader2, Plus, Pencil, Trash2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCompanyReviews, useCompanyReviewMutations, type CompanyReview } from "@/hooks/useCompanyReviews";
import { DataError } from "@/components/lux/DataError";
import { usePermissions } from "@/hooks/usePermissions";
import { useConfirm } from "@/hooks/confirm-context";
import { cn } from "@/lib/utils";

interface Props {
  companyId: string;
  onReprocess?: () => void;
}

const relativeDate = (iso: string | null): string => {
  if (!iso) return "";
  const d = new Date(iso);
  const now = Date.now();
  const diff = Math.floor((now - d.getTime()) / 1000);
  if (diff < 60) return "agora";
  if (diff < 3600) return `${Math.floor(diff / 60)}min atrás`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h atrás`;
  if (diff < 2592000) return `${Math.floor(diff / 86400)}d atrás`;
  if (diff < 31536000) return `${Math.floor(diff / 2592000)}mês atrás`;
  return `${Math.floor(diff / 31536000)}a atrás`;
};

const Stars = ({ value }: { value: number | null }) => {
  const rating = Math.round(value ?? 0);
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`h-3 w-3 ${
            n <= rating ? "fill-warning text-warning" : "text-muted-foreground"
          }`}
        />
      ))}
      {value != null && (
        <span className="text-[10px] text-muted-foreground ml-1 font-mono">{value.toFixed(1)}</span>
      )}
    </div>
  );
};

export const CompanyReviewsList = ({ companyId, onReprocess }: Props) => {
  const { data: reviews = [], isLoading, isError, refetch } = useCompanyReviews(companyId, 10);
  const { criar, atualizar, excluir } = useCompanyReviewMutations(companyId);
  const { can } = usePermissions();
  const confirmar = useConfirm();

  const podeCriar = can("companies", "create");
  const podeEditar = can("companies", "edit");
  const podeExcluir = can("companies", "delete");

  const [dialogAberto, setDialogAberto] = useState(false);
  const [emEdicao, setEmEdicao] = useState<CompanyReview | null>(null);
  const [autor, setAutor] = useState("");
  const [nota, setNota] = useState(5);
  const [comentario, setComentario] = useState("");

  const fechar = () => setDialogAberto(false);

  const abrirNova = () => {
    setEmEdicao(null);
    setAutor("");
    setNota(5);
    setComentario("");
    setDialogAberto(true);
  };

  const abrirEdicao = (review: CompanyReview) => {
    setEmEdicao(review);
    setAutor(review.author_name ?? "");
    setNota(review.rating ?? 5);
    setComentario(review.comment ?? "");
    setDialogAberto(true);
  };

  const salvando = criar.isPending || atualizar.isPending;
  const salvar = () => {
    const payload = { author_name: autor, rating: nota, comment: comentario };
    if (emEdicao) {
      atualizar.mutate({ id: emEdicao.id, ...payload }, { onSuccess: fechar });
    } else {
      criar.mutate(payload, { onSuccess: fechar });
    }
  };

  const remover = async (review: CompanyReview) => {
    const ok = await confirmar({
      title: "Remover avaliação?",
      description: "A avaliação será apagada desta empresa e não poderá ser recuperada.",
      confirmLabel: "Remover",
      variant: "destructive",
    });
    if (ok) excluir.mutate(review.id);
  };

  const botaoNova = podeCriar ? (
    <Button size="sm" variant="outline" onClick={abrirNova} className="gap-1.5">
      <Plus className="h-3 w-3" /> Nova avaliação
    </Button>
  ) : null;

  const dialog = (
    <Dialog open={dialogAberto} onOpenChange={setDialogAberto}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{emEdicao ? "Editar avaliação" : "Nova avaliação"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <label htmlFor="review-autor" className="text-xs font-medium text-muted-foreground">
              Autor
            </label>
            <Input
              id="review-autor"
              value={autor}
              onChange={(e) => setAutor(e.target.value)}
              placeholder="Nome de quem avaliou (opcional)"
              maxLength={120}
            />
          </div>
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">Nota</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={`${n} estrela${n > 1 ? "s" : ""}`}
                  aria-pressed={nota === n}
                  onClick={() => setNota(n)}
                  className="p-0.5"
                >
                  <Star
                    className={cn(
                      "h-5 w-5 transition-colors",
                      n <= nota ? "fill-warning text-warning" : "text-muted-foreground",
                    )}
                  />
                </button>
              ))}
              <span className="text-xs text-muted-foreground ml-1 font-mono">{nota.toFixed(1)}</span>
            </div>
          </div>
          <div className="space-y-1">
            <label htmlFor="review-comentario" className="text-xs font-medium text-muted-foreground">
              Comentário
            </label>
            <Textarea
              id="review-comentario"
              value={comentario}
              onChange={(e) => setComentario(e.target.value)}
              placeholder="O que o cliente disse sobre a empresa (opcional)"
              rows={4}
              maxLength={2000}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={fechar} disabled={salvando}>
            Cancelar
          </Button>
          <Button onClick={salvar} disabled={salvando} className="gap-1.5">
            {salvando && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {emEdicao ? "Salvar" : "Registrar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8 text-xs text-muted-foreground gap-2">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Carregando avaliações...
      </div>
    );
  }

  if (isError) {
    return (
      <DataError
        message="Não foi possível carregar as avaliações desta empresa."
        onRetry={() => void refetch()}
      />
    );
  }

  if (reviews.length === 0) {
    return (
      <div className="py-6 text-center space-y-3">
        <MessageSquare className="h-8 w-8 text-muted-foreground mx-auto" />
        <p className="text-xs text-muted-foreground">
          Nenhuma avaliação registrada para esta empresa.
        </p>
        <div className="flex items-center justify-center gap-2">
          {botaoNova}
          {onReprocess && (
            <Button size="sm" variant="outline" onClick={onReprocess} className="gap-1.5">
              <MessageSquare className="h-3 w-3" /> Reprocessar com reviews individuais
            </Button>
          )}
        </div>
        {dialog}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
          {reviews.length} avaliação{reviews.length > 1 ? "ões" : ""}
        </span>
        {botaoNova}
      </div>
      {reviews.map((r) => {
        const raw = r.raw_data as { url?: string; link?: string } | null;
        const externalUrl = raw?.url ?? raw?.link ?? null;
        return (
          <Card key={r.id} className="p-3 bg-secondary/20 border-border/30">
            <div className="flex items-start gap-2.5">
              <Avatar className="h-7 w-7 shrink-0">
                {r.author_avatar && <AvatarImage src={r.author_avatar} alt={r.author_name ?? "avatar"} />}
                <AvatarFallback className="text-[10px] bg-primary/10 text-primary">
                  {(r.author_name ?? "?").slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-medium text-foreground truncate">
                      {r.author_name ?? "Anônimo"}
                    </span>
                    <Stars value={r.rating} />
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-[10px] text-muted-foreground">{relativeDate(r.reviewed_at)}</span>
                    {externalUrl && (
                      <a
                        href={externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted-foreground hover:text-primary"
                        title="Ver original"
                      >
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {podeEditar && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6"
                        onClick={() => abrirEdicao(r)}
                        title="Editar avaliação"
                        aria-label="Editar avaliação"
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>
                    )}
                    {podeExcluir && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6 text-muted-foreground hover:text-destructive"
                        onClick={() => remover(r)}
                        disabled={excluir.isPending}
                        title="Remover avaliação"
                        aria-label="Remover avaliação"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </div>
                {r.comment && (
                  <p className="text-[11px] text-muted-foreground mt-1 whitespace-pre-wrap line-clamp-4">
                    {r.comment}
                  </p>
                )}
                {r.owner_response && (
                  <div className="mt-2 pl-2 border-l-2 border-primary/30">
                    <p className="text-[10px] text-primary font-medium">Resposta do dono</p>
                    <p className="text-[11px] text-muted-foreground line-clamp-3">{r.owner_response}</p>
                  </div>
                )}
              </div>
            </div>
          </Card>
        );
      })}
      {dialog}
    </div>
  );
};