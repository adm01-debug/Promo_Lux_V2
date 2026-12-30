import { useEffect, useRef, useState } from "react";
import { carregarTurnstile, type TurnstileApi } from "@/lib/turnstile";

interface VerificacaoAntirroboProps {
  siteKey: string;
  /** Muda a cada uso: o comprovante vale uma vez só. */
  rodada: number;
  onToken: (token: string | null) => void;
}

/**
 * Fica invisível; só aparece quando a Cloudflare precisa de um clique da pessoa.
 * E109: precisa ser renderizado DENTRO do formulário. Com o cartão de login em 3D a
 * 200px, montado ao lado ele ficava atrás do cartão (ou fora da tela) e a pessoa
 * não tinha como completar a verificação.
 */
export function VerificacaoAntirrobo({ siteKey, rodada, onToken }: VerificacaoAntirroboProps) {
  const alvo = useRef<HTMLDivElement>(null);
  const widget = useRef<{ api: TurnstileApi; id: string } | null>(null);
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    let ativo = true;
    carregarTurnstile()
      .then((api) => {
        if (!ativo || !alvo.current) return;
        const id = api.render(alvo.current, {
          sitekey: siteKey,
          language: "pt-br",
          appearance: "interaction-only",
          callback: (token) => {
            setFalhou(false);
            onToken(token);
          },
          "expired-callback": () => onToken(null),
          "error-callback": () => {
            setFalhou(true);
            onToken(null);
          },
        });
        if (id) widget.current = { api, id };
        else setFalhou(true);
      })
      .catch(() => ativo && setFalhou(true));
    return () => {
      ativo = false;
      if (widget.current) widget.current.api.remove(widget.current.id);
      widget.current = null;
      onToken(null);
    };
  }, [siteKey, onToken]);

  useEffect(() => {
    if (rodada > 0 && widget.current) widget.current.api.reset(widget.current.id);
  }, [rodada]);

  return (
    <div className="flex flex-col items-center gap-2">
      <div ref={alvo} data-testid="verificacao-antirrobo" />
      {falhou && (
        <p role="alert" className="text-xs text-destructive text-center">
          Não foi possível fazer a verificação de segurança. Recarregue a página ou desative o bloqueador de anúncios.
        </p>
      )}
    </div>
  );
}
