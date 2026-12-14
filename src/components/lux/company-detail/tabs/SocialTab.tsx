import {
  AlertCircle,
  Heart,
  Camera,
  Loader2,
  MessageCircle,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import {
  useColetarSinaisSociais,
  useCompanySocialSignals,
} from "@/hooks/useCompanySocialSignals";
import { sanitizeUrl } from "@/lib/sanitize";
import type { PostSocial, Sentimento } from "@/lib/social-signals";

interface SocialTabProps {
  /** `companies.instagram_url` — pode vir como `@handle`, handle solto ou URL. */
  instagramUrl?: string | null;
}

const SENTIMENTO_ESTILO: Record<
  Sentimento,
  { rotulo: string; classe: string; Icone: typeof ThumbsUp }
> = {
  positivo: {
    rotulo: "Positivo",
    classe: "bg-success/10 text-success border-success/30",
    Icone: ThumbsUp,
  },
  neutro: {
    rotulo: "Neutro",
    classe: "bg-muted text-muted-foreground border-border/40",
    Icone: MessageCircle,
  },
  negativo: {
    rotulo: "Negativo",
    classe: "bg-destructive/10 text-destructive border-destructive/30",
    Icone: ThumbsDown,
  },
};

function formatarNumero(valor: number | null): string {
  if (valor === null) return "—";
  if (valor >= 1_000_000) return `${(valor / 1_000_000).toFixed(1)}M`;
  if (valor >= 1_000) return `${(valor / 1_000).toFixed(1)}k`;
  return String(valor);
}

function formatarData(iso: string | null): string {
  if (!iso) return "sem data";
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return "sem data";
  return data.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function CartaoPost({ post }: { post: PostSocial }) {
  const estilo = SENTIMENTO_ESTILO[post.sentimento];
  const imagem = post.imagem ? sanitizeUrl(post.imagem) : null;
  const link = post.url ? sanitizeUrl(post.url) : null;
  return (
    <div className="glass rounded-lg p-3 flex gap-3">
      {imagem ? (
        <img
          src={imagem}
          alt=""
          loading="lazy"
          className="h-16 w-16 rounded-md object-cover flex-shrink-0 bg-muted"
        />
      ) : (
        <div className="h-16 w-16 rounded-md bg-muted flex items-center justify-center flex-shrink-0">
          <Camera className="h-5 w-5 text-muted-foreground" />
        </div>
      )}
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-xs text-foreground line-clamp-2">
          {post.legenda ?? (
            <span className="italic text-muted-foreground">sem legenda</span>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <Heart className="h-3 w-3" /> {formatarNumero(post.curtidas)}
          </span>
          <span className="flex items-center gap-1">
            <MessageCircle className="h-3 w-3" />{" "}
            {formatarNumero(post.comentarios)}
          </span>
          <span>{formatarData(post.publicadoEm)}</span>
          {post.ehReels && (
            <Badge variant="outline" className="text-[9px] px-1 py-0">
              Reels
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className={`text-[9px] px-1.5 py-0 gap-1 ${estilo.classe}`}
          >
            <estilo.Icone className="h-2.5 w-2.5" /> {estilo.rotulo}
          </Badge>
          {link && (
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] text-primary hover:underline"
            >
              abrir post
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Aba "Social" da ficha (gap D6). Mostra o que ja foi coletado do Instagram da
 * empresa — seguidores, ultimos posts, engajamento e sentimento estimado por
 * lexico — e permite enfileirar uma coleta nova sem sair da ficha.
 */
export const SocialTab = ({ instagramUrl }: SocialTabProps) => {
  const { handle, sinais, carregando, erro, recarregar } =
    useCompanySocialSignals(instagramUrl);
  const { podeColetar, coletar, coletando } =
    useColetarSinaisSociais(instagramUrl);

  const executarColeta = async () => {
    try {
      await coletar();
      toast({
        title: "Coleta enfileirada",
        description: `Perfil e posts de @${handle} entram na ficha em instantes.`,
      });
    } catch (e) {
      toast({
        title: "Nao foi possivel enfileirar a coleta",
        description: e instanceof Error ? e.message : String(e),
        variant: "destructive",
      });
    }
  };

  if (!podeColetar) {
    return (
      <div className="glass rounded-lg p-4 space-y-2 text-center">
        <Camera className="h-6 w-6 mx-auto text-muted-foreground" />
        <p className="text-xs text-foreground">
          Esta empresa nao tem perfil do Instagram cadastrado.
        </p>
        <p className="text-[10px] text-muted-foreground">
          Preencha o campo Instagram da empresa para ver posts, sentimento e
          engajamento aqui.
        </p>
      </div>
    );
  }

  if (carregando) {
    return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Carregando sinais de @
        {handle}…
      </div>
    );
  }

  if (erro) {
    return (
      <div className="glass rounded-lg p-4 space-y-2">
        <p className="text-xs text-destructive flex items-center gap-1.5">
          <AlertCircle className="h-3.5 w-3.5" /> Falha ao ler os sinais
          sociais: {erro}
        </p>
        <Button
          size="sm"
          variant="outline"
          className="text-xs gap-1.5"
          onClick={() => recarregar()}
        >
          <RefreshCw className="h-3 w-3" /> Tentar de novo
        </Button>
      </div>
    );
  }

  const { perfil, posts, resumo, coletadoEm, coletaVazia } = sinais;
  const semColeta = !coletadoEm;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-foreground">
          <Camera className="h-3.5 w-3.5 text-primary" />
          <span className="font-medium">@{handle}</span>
          {perfil?.verificado && (
            <Badge variant="outline" className="text-[9px] px-1 py-0">
              verificado
            </Badge>
          )}
        </div>
        <Button
          size="sm"
          variant="outline"
          className="text-xs gap-1.5"
          onClick={executarColeta}
          disabled={coletando}
        >
          {coletando ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <RefreshCw className="h-3 w-3" />
          )}
          {semColeta ? "Coletar agora" : "Atualizar coleta"}
        </Button>
      </div>

      {(semColeta || coletaVazia) && (
        <div className="glass rounded-lg p-4 space-y-1 text-center">
          <p className="text-xs text-foreground">
            {semColeta
              ? "Nenhuma coleta do Instagram para esta empresa ainda."
              : "A ultima coleta nao trouxe perfil nem posts (perfil privado ou handle incorreto)."}
          </p>
          <p className="text-[10px] text-muted-foreground">
            Use "Coletar agora" para enfileirar perfil e ultimos posts.
          </p>
        </div>
      )}

      {perfil && (
        <div className="grid grid-cols-3 gap-2">
          <div className="glass rounded-lg p-2.5 text-center">
            <span className="text-[9px] uppercase tracking-widest text-muted-foreground">
              Seguidores
            </span>
            <p className="text-sm font-semibold text-foreground">
              {formatarNumero(perfil.seguidores)}
            </p>
          </div>
          <div className="glass rounded-lg p-2.5 text-center">
            <span className="text-[9px] uppercase tracking-widest text-muted-foreground">
              Publicacoes
            </span>
            <p className="text-sm font-semibold text-foreground">
              {formatarNumero(perfil.publicacoes)}
            </p>
          </div>
          <div className="glass rounded-lg p-2.5 text-center">
            <span className="text-[9px] uppercase tracking-widest text-muted-foreground">
              Engajamento
            </span>
            <p className="text-sm font-semibold text-foreground">
              {resumo.engajamentoMedio === null
                ? "—"
                : `${resumo.engajamentoMedio}%`}
            </p>
          </div>
        </div>
      )}

      {perfil?.bio && (
        <p className="text-[11px] text-muted-foreground italic line-clamp-3">
          "{perfil.bio}"
        </p>
      )}

      {posts.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
          <span className="text-muted-foreground">Sentimento dos posts:</span>
          <Badge
            variant="outline"
            className={`px-1.5 py-0 ${SENTIMENTO_ESTILO.positivo.classe}`}
          >
            {resumo.positivos} positivo(s)
          </Badge>
          <Badge
            variant="outline"
            className={`px-1.5 py-0 ${SENTIMENTO_ESTILO.neutro.classe}`}
          >
            {resumo.neutros} neutro(s)
          </Badge>
          <Badge
            variant="outline"
            className={`px-1.5 py-0 ${SENTIMENTO_ESTILO.negativo.classe}`}
          >
            {resumo.negativos} negativo(s)
          </Badge>
        </div>
      )}

      <div className="space-y-2">
        {posts.map((post) => (
          <CartaoPost key={post.id} post={post} />
        ))}
      </div>

      {coletadoEm && (
        <p className="text-[10px] text-muted-foreground">
          Coleta de {formatarData(coletadoEm)} · sentimento estimado por
          palavras-chave, nao substitui leitura.
        </p>
      )}
    </div>
  );
};
