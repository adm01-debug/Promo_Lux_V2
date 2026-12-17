import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { navigateToPath } from "@/lib/deepLink";

/**
 * A-099 — Monitoramento, Empresas (Admin) e Enriquecimento por CNPJ abriam sem
 * menu lateral e sem nenhuma saída: quem entrava dependia do botão "voltar" do
 * navegador para retornar ao app.
 *
 * Volta pelo mesmo canal dos deep links (`navigateToPath`), que vira
 * `navigate()` do react-router — não recarrega a página nem joga fora o cache
 * das consultas.
 */
export function VoltarAoApp({ para = "/", rotulo = "Voltar ao app" }: { para?: string; rotulo?: string }) {
  return (
    <Button
      variant="ghost"
      size="sm"
      className="gap-1.5 -ml-2 text-muted-foreground hover:text-foreground"
      onClick={() => navigateToPath(para)}
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      {rotulo}
    </Button>
  );
}
