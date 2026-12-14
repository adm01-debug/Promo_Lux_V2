import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/auth-context";
import { toast } from "@/hooks/use-toast";

/** F25: bucket e policies em supabase/migrations/20261214290000_avatar_perfil_f25.sql. */
const BUCKET = "avatars";
const MAX_BYTES = 2 * 1024 * 1024;
const TIPOS_ACEITOS = ["image/png", "image/jpeg", "image/webp"];

const extensaoDe = (mime: string): string =>
  mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";

const iniciaisDe = (nome: string, email: string): string => {
  const base = nome.trim() || email;
  const partes = base.split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
};

/**
 * Upload do avatar de perfil. Grava o arquivo no bucket `avatars` sob a pasta
 * do proprio usuario, atualiza `profiles.avatar_url` (usado por MemberRow,
 * AuditTrailPanel) e `user_metadata.avatar_url` (usado pelo Header em
 * Index.tsx), para o rosto trocar em todas as telas sem novo deploy.
 */
export function AvatarUploader({ nome }: { nome?: string }) {
  const { user } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!user) return;
    let ativo = true;
    supabase
      .from("profiles")
      .select("avatar_url")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (ativo) setUrl(data?.avatar_url ?? null);
      });
    return () => {
      ativo = false;
    };
  }, [user]);

  const persistir = useCallback(
    async (avatarUrl: string | null) => {
      if (!user) return;
      const { data, error } = await supabase
        .from("profiles")
        .update({ avatar_url: avatarUrl })
        .eq("id", user.id)
        .select("id");
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error("Seu perfil não foi atualizado — verifique suas permissões.");
      }
      // Header/Index.tsx leem `user_metadata.avatar_url`; falha aqui nao
      // invalida o upload, o avatar de Configuracoes ja esta gravado.
      const { error: metaError } = await supabase.auth.updateUser({
        data: { avatar_url: avatarUrl },
      });
      if (metaError) console.warn("avatar_metadata_falhou:", metaError.message);
      setUrl(avatarUrl);
    },
    [user],
  );

  const enviar = useCallback(
    async (arquivo: File) => {
      if (!user) return;
      if (!TIPOS_ACEITOS.includes(arquivo.type)) {
        toast({ title: "Formato não suportado", description: "Use PNG, JPG ou WEBP.", variant: "destructive" });
        return;
      }
      if (arquivo.size > MAX_BYTES) {
        toast({ title: "Arquivo muito grande", description: "O avatar deve ter no máximo 2 MB.", variant: "destructive" });
        return;
      }

      setSalvando(true);
      try {
        const caminho = `${user.id}/avatar.${extensaoDe(arquivo.type)}`;
        const { error: uploadError } = await supabase.storage
          .from(BUCKET)
          .upload(caminho, arquivo, { upsert: true, contentType: arquivo.type, cacheControl: "60" });
        if (uploadError) throw uploadError;

        const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(caminho);
        // cache-bust: o caminho e fixo (upsert), entao o CDN serviria a foto antiga.
        await persistir(`${pub.publicUrl}?v=${Date.now()}`);
        toast({ title: "Avatar atualizado" });
      } catch (erro) {
        toast({
          title: "Não foi possível enviar o avatar",
          description: (erro as Error).message,
          variant: "destructive",
        });
      } finally {
        setSalvando(false);
        if (inputRef.current) inputRef.current.value = "";
      }
    },
    [user, persistir],
  );

  const remover = useCallback(async () => {
    if (!user) return;
    setSalvando(true);
    try {
      const { data: arquivos } = await supabase.storage.from(BUCKET).list(user.id);
      if (arquivos && arquivos.length > 0) {
        const { error: rmError } = await supabase.storage
          .from(BUCKET)
          .remove(arquivos.map((a) => `${user.id}/${a.name}`));
        // Arquivo orfao nao impede desligar o avatar: segue para o perfil.
        if (rmError) console.warn("avatar_arquivo_nao_removido:", rmError.message);
      }
      await persistir(null);
      toast({ title: "Avatar removido" });
    } catch (erro) {
      toast({ title: "Não foi possível remover", description: (erro as Error).message, variant: "destructive" });
    } finally {
      setSalvando(false);
    }
  }, [user, persistir]);

  if (!user) return null;

  return (
    <div className="space-y-2">
      <Label className="text-xs text-muted-foreground">Foto do perfil</Label>
      <div className="flex items-center gap-4">
        <Avatar className="h-16 w-16 border border-border/40">
          {url ? <AvatarImage src={url} alt={user.email ?? "Avatar"} /> : null}
          <AvatarFallback className="text-sm">{iniciaisDe(nome ?? "", user.email ?? "")}</AvatarFallback>
        </Avatar>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept={TIPOS_ACEITOS.join(",")}
            className="hidden"
            onChange={(e) => {
              const arquivo = e.target.files?.[0];
              if (arquivo) void enviar(arquivo);
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-2"
            disabled={salvando}
            onClick={() => inputRef.current?.click()}
          >
            {salvando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            {url ? "Trocar foto" : "Enviar foto"}
          </Button>
          {url && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="gap-2 text-destructive hover:text-destructive"
              disabled={salvando}
              onClick={() => void remover()}
            >
              <Trash2 className="h-4 w-4" /> Remover
            </Button>
          )}
        </div>
      </div>
      <p className="text-[11px] text-muted-foreground">PNG, JPG ou WEBP, até 2 MB.</p>
    </div>
  );
}