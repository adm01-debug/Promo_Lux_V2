import { useMemo, useState } from "react";
import { LifeBuoy, Mail, Search, Shield } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { HELP_DESTINATIONS } from "@/lib/helpLinks";
import {
  buscarArtigos,
  categoriasComArtigos,
  type HelpCategoryId,
} from "@/lib/helpContent";

/**
 * Central de Ajuda publica (`/ajuda`).
 *
 * Substitui o antigo item de menu que abria o dominio morto `lux-ai.com.br`.
 * O conteudo vem de `src/lib/helpContent.ts`, escrito a partir dos recursos que
 * existem no produto.
 */
export default function HelpCenter() {
  const [termo, setTermo] = useState("");
  const [categoria, setCategoria] = useState<HelpCategoryId | null>(null);

  const categorias = useMemo(() => categoriasComArtigos(), []);
  const artigos = useMemo(() => buscarArtigos(termo, categoria), [termo, categoria]);

  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-2">
          <h1 className="text-2xl font-bold text-foreground">Central de Ajuda</h1>
          <p className="text-sm text-muted-foreground">
            Guias curtos para as tarefas do dia a dia. Sem resposta aqui? O suporte responde
            por e-mail.
          </p>
        </header>

        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={termo}
              onChange={(e) => setTermo(e.target.value)}
              placeholder="Buscar por assunto, tela ou tarefa"
              aria-label="Buscar artigos de ajuda"
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoria">
            <Button
              type="button"
              size="sm"
              variant={categoria === null ? "default" : "outline"}
              aria-pressed={categoria === null}
              onClick={() => setCategoria(null)}
            >
              Todos
            </Button>
            {categorias.map((c) => (
              <Button
                key={c.id}
                type="button"
                size="sm"
                variant={categoria === c.id ? "default" : "outline"}
                aria-pressed={categoria === c.id}
                title={c.resumo}
                onClick={() => setCategoria(c.id)}
              >
                {c.label}
              </Button>
            ))}
          </div>
        </div>

        {artigos.length === 0 ? (
          <div
            className="rounded-lg border border-border bg-card p-6 text-center"
            data-testid="help-empty"
          >
            <p className="text-sm font-medium text-foreground">
              Nenhum artigo encontrado para "{termo}".
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Tente outro termo ou fale com o suporte.
            </p>
            <Button
              type="button"
              className="mt-4"
              variant="outline"
              onClick={() => {
                setTermo("");
                setCategoria(null);
              }}
            >
              Limpar busca
            </Button>
          </div>
        ) : (
          <ul className="space-y-3" data-testid="help-articles">
            {artigos.map((artigo) => (
              <li key={artigo.id}>
                <details className="group rounded-lg border border-border bg-card px-4 py-3">
                  <summary className="cursor-pointer list-none text-sm font-medium text-foreground marker:hidden">
                    <span className="flex items-center justify-between gap-3">
                      {artigo.titulo}
                      <span className="text-xs font-normal text-muted-foreground group-open:hidden">
                        abrir
                      </span>
                    </span>
                    <span className="mt-1 block text-xs font-normal text-muted-foreground">
                      {artigo.resumo}
                    </span>
                  </summary>
                  <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-foreground">
                    {artigo.passos.map((passo) => (
                      <li key={passo}>{passo}</li>
                    ))}
                  </ol>
                </details>
              </li>
            ))}
          </ul>
        )}

        <section className="rounded-lg border border-border bg-card p-6" aria-labelledby="suporte">
          <h2 id="suporte" className="flex items-center gap-2 text-base font-semibold text-foreground">
            <LifeBuoy className="h-4 w-4" /> Ainda precisa de ajuda?
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Descreva o que voce tentou fazer e o que aconteceu. O time de suporte responde pelo
            e-mail abaixo.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button asChild variant="default">
              <a href={HELP_DESTINATIONS.supportEmail}>
                <Mail className="mr-2 h-4 w-4" /> Falar com o suporte
              </a>
            </Button>
            <Button asChild variant="outline">
              <a href={HELP_DESTINATIONS.errorEmail}>
                <Shield className="mr-2 h-4 w-4" /> Reportar um erro
              </a>
            </Button>
          </div>
        </section>

        <footer className="flex flex-wrap gap-4 text-xs text-muted-foreground">
          <a className="underline hover:text-foreground" href="/">
            Voltar para a plataforma
          </a>
          <a className="underline hover:text-foreground" href="/status">
            Status da plataforma
          </a>
          <a className="underline hover:text-foreground" href="/privacidade">
            Politica de privacidade
          </a>
        </footer>
      </div>
    </div>
  );
}