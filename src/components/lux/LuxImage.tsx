import { useState, useEffect } from "react";
import { useResetOnChange } from "@/hooks/useSyncedState";
import { cn } from "@/lib/utils";

interface LuxImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  /** Ocupa o container inteiro (usar quando o pai ja define tamanho). */
  fill?: boolean;
  fallbackIcon?: React.ReactNode;
  /** Classe do container do fallback e do placeholder. */
  wrapperClassName?: string;
}

/**
 * Recuperado da branch `claude/dns-guard-261113` (tag `arquivo/2026-12-04/branches-claude-dns-guard-261113`),
 * onde nasceu completo mas nunca foi importado por ninguem. Ligado agora para resolver
 * dois defeitos do padrao anterior (`<img>` cru + `display="none"` no erro):
 *   1. imagem que falha deixava um buraco vazio em vez de um fallback;
 *   2. sem placeholder enquanto carrega, o layout "pulava".
 *
 * Diferencas em relacao ao original: sem `framer-motion` (economia de bundle e
 * porque a transicao CSS resolve), `style` do consumidor preservado, `loading="lazy"`
 * e `decoding="async"` como default.
 */
export function LuxImage({
  src,
  alt = "",
  className,
  wrapperClassName,
  fallbackIcon,
  fill = true,
  ...props
}: LuxImageProps) {
  // Trocar a origem comeca de novo em "loading".
  const [status, setStatus] = useResetOnChange<"loading" | "loaded" | "error">(
    src ?? "",
    "loading",
  );

  const failed = status === "error" || !src;

  if (failed) {
    return (
      <div
        className={cn(
          "bg-secondary/50 flex items-center justify-center overflow-hidden",
          fill && "h-full w-full",
          wrapperClassName,
          className,
        )}
        aria-hidden
      >
        {fallbackIcon ?? (
          <span className="text-muted-foreground/40 text-[10px] uppercase font-bold tracking-widest">
            N/A
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative overflow-hidden",
        status === "loading" && "bg-muted/40 animate-pulse",
        fill && "h-full w-full",
        wrapperClassName,
      )}
    >
      <img
        src={src}
        alt={alt}
        loading={props.loading ?? "lazy"}
        decoding={props.decoding ?? "async"}
        onLoad={(e) => {
          setStatus("loaded");
          props.onLoad?.(e);
        }}
        onError={(e) => {
          setStatus("error");
          props.onError?.(e);
        }}
        {...props}
        className={cn(
          "w-full h-full object-cover transition-opacity duration-300",
          status === "loading" ? "opacity-0" : "opacity-100",
          className,
        )}
      />
    </div>
  );
}

export default LuxImage;
