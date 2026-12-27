import { useState } from "react";
import {
  Puzzle,
  Copy,
  ExternalLink,
  CheckCircle2,
  KeyRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/lib/aviso";
import { useApiKeys } from "@/hooks/useApiKeys";

const SUPABASE_URL =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? "";
const PASSOS = [
  "Baixe a pasta `extension/` do repositório (Code > Download ZIP) e extraia.",
  "Abra chrome://extensions, ligue o Modo desenvolvedor e clique em Carregar sem compactação.",
  "Selecione a pasta `extension` extraída.",
  "Abra o popup da extensão, cole a URL do projeto e a chave gerada abaixo.",
  "Entre em um perfil ou empresa do LinkedIn e clique em Enviar página atual.",
];

/**
 * Painel que entrega o que a extensao do Chrome precisa para funcionar: a URL
 * do projeto e uma API key com o scope `extension`. A chave so aparece uma vez
 * (o banco guarda o hash), por isso o bloco de copia fica visivel ate recarregar.
 */
export function LinkedInExtensionPanel() {
  const { data: keys = [], createKey } = useApiKeys();
  const [nome, setNome] = useState("Extensão do Chrome");
  const [chaveGerada, setChaveGerada] = useState<string | null>(null);

  const chavesDeExtensao = keys.filter(
    (k) => k.active && k.scopes.includes("extension"),
  );

  async function gerar() {
    const nomeLimpo = nome.trim() || "Extensão do Chrome";
    const resultado = await createKey.mutateAsync({
      name: nomeLimpo,
      scopes: ["extension"],
    });
    setChaveGerada(resultado.full);
    toast.success("Chave criada", {
      description: "Copie agora: ela não é exibida de novo.",
    });
  }

  async function copiar(valor: string, rotulo: string) {
    try {
      await navigator.clipboard.writeText(valor);
      toast.success(`${rotulo} copiado`);
    } catch {
      toast.error(`Não consegui copiar ${rotulo}`);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Puzzle className="h-4 w-4" /> Extensão do Chrome (LinkedIn → LUX)
          </CardTitle>
          <CardDescription>
            Envia o perfil ou a empresa aberta no LinkedIn direto para a sua
            base: a empresa é criada/reaproveitada e a pessoa entra como decisor
            vinculado a ela.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ol className="space-y-2 text-sm text-muted-foreground">
            {PASSOS.map((passo, indice) => (
              <li key={passo} className="flex gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                  {indice + 1}
                </span>
                <span>{passo}</span>
              </li>
            ))}
          </ol>
          <Button variant="outline" size="sm" asChild>
            <a
              href="https://github.com/adm01-debug/Promo_Lux_V2/archive/refs/heads/main.zip"
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink className="mr-2 h-3.5 w-3.5" /> Baixar o repositório
            </a>
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Credenciais da extensão</CardTitle>
          <CardDescription>
            A extensão usa API key (não usa login), então a chave pode ser
            revogada a qualquer momento em API Keys.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="ext-url">URL do projeto Supabase</Label>
            <div className="flex gap-2">
              <Input
                id="ext-url"
                readOnly
                value={SUPABASE_URL}
                placeholder="defina VITE_SUPABASE_URL"
              />
              <Button
                variant="outline"
                size="icon"
                onClick={() => copiar(SUPABASE_URL, "URL")}
                disabled={!SUPABASE_URL}
                aria-label="Copiar URL do projeto"
              >
                <Copy className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ext-nome">Nome da chave</Label>
            <div className="flex gap-2">
              <Input
                id="ext-nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                maxLength={60}
              />
              <Button onClick={gerar} disabled={createKey.isPending}>
                <KeyRound className="mr-2 h-3.5 w-3.5" />
                {createKey.isPending ? "Gerando..." : "Gerar chave"}
              </Button>
            </div>
          </div>

          {chaveGerada && (
            <div className="rounded-md border border-primary/40 bg-primary/5 p-3">
              <p className="mb-2 text-xs font-medium">
                Copie a chave agora — ela não será exibida novamente:
              </p>
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={chaveGerada}
                  className="font-mono text-xs"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => copiar(chaveGerada, "Chave")}
                  aria-label="Copiar chave"
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">
              Chaves de extensão ativas
            </p>
            {chavesDeExtensao.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Nenhuma chave com scope extension ainda.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {chavesDeExtensao.map((chave) => (
                  <li
                    key={chave.id}
                    className="flex items-center justify-between rounded-md border px-3 py-2 text-xs"
                  >
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-success-text" />
                      {chave.name}
                      <span className="font-mono text-muted-foreground">
                        {chave.prefix}…
                      </span>
                    </span>
                    <Badge variant="secondary">{chave.scopes.join(", ")}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
