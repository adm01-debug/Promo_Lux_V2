import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Eye, EyeOff } from "lucide-react";
import { toast } from "@/lib/aviso";
import { cn } from "@/lib/utils";
import { DataError } from "@/components/lux/DataError";
import type { ConectorCrm } from "./crm-conectores";

interface RespostaSync {
  companies_synced: number;
  created?: number;
  updated?: number;
  criadas?: number;
  atualizadas?: number;
  failed?: number;
  falhas?: number;
  /** O que veio do CRM no pull. O HubSpot não informa `unmatched`. */
  pull?: { unmatched?: number; errors?: string[] } | null;
}

/** Resumo legível da sincronização: cada edge function usa nomes diferentes. */
function resumoSync(d: RespostaSync): string {
  const criadas = d.created ?? d.criadas ?? 0;
  const atualizadas = d.updated ?? d.atualizadas ?? 0;
  const falhas = d.failed ?? d.falhas ?? 0;
  return `Sincronizado: ${d.companies_synced} empresas (${criadas} criadas, ${atualizadas} atualizadas, ${falhas} falhas)`;
}

/**
 * Contas que existem no CRM e não têm correspondente no LUX. Elas não entram
 * sozinhas (quem escolhe o que importar é o time), mas antes sumiam em
 * silêncio: a tela dizia "sincronizado" e ninguém sabia que ficaram de fora.
 */
function fraseSemCorrespondente(quantidade: number): string {
  return `${quantidade} ${
    quantidade === 1 ? "conta do CRM" : "contas do CRM"
  } sem correspondente no LUX`;
}

/**
 * Painel de conexão com um CRM externo. Lê/grava `org_integrations` e chama a
 * edge function do provider. Antes só existia para o HubSpot; Salesforce e
 * Pipedrive usam a mesma tela mudando só as credenciais.
 */
export function CrmPanel({ conector }: { conector: ConectorCrm }) {
  const {
    provider,
    nome,
    emoji,
    descricao,
    funcao,
    campos,
    campoObrigatorio,
    ajuda,
  } = conector;
  const { activeOrgId } = useActiveOrganization();
  const qc = useQueryClient();
  const [valores, setValores] = useState<Record<string, string>>({});
  const [visiveis, setVisiveis] = useState<Record<string, boolean>>({});
  const chaveQuery = [`${provider}-integration`, activeOrgId];

  const {
    data: integration,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: chaveQuery,
    queryFn: async () => {
      if (!activeOrgId) return null;
      const { data, error } = await supabase
        .from("org_integrations")
        .select("id, enabled, last_synced_at, config")
        .eq("organization_id", activeOrgId)
        .eq("provider", provider)
        .maybeSingle();
      if (error) throw error;
      return data as {
        id: string;
        enabled: boolean;
        last_synced_at: string | null;
        config: Record<string, string>;
      } | null;
    },
    enabled: !!activeOrgId,
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!activeOrgId) throw new Error("Org nao selecionada");
      const preenchidos = Object.fromEntries(
        Object.entries(valores)
          .map(([k, v]) => [k, v.trim()])
          .filter(([, v]) => v.length > 0),
      );
      // Sem nenhum campo obrigatório no formulário e com credencial já gravada,
      // "Salvar" sem nada digitado só reaplicaria o que existe — recusa para não
      // apagar credencial por engano.
      if (
        Object.keys(preenchidos).length === 0 &&
        integration?.config?.[campoObrigatorio]
      ) {
        throw new Error("Digite o novo valor para rotacionar");
      }
      if (
        !preenchidos[campoObrigatorio] &&
        !integration?.config?.[campoObrigatorio]
      ) {
        const rotulo =
          campos.find((c) => c.chave === campoObrigatorio)?.rotulo ??
          campoObrigatorio;
        throw new Error(`${rotulo} nao pode ser vazio`);
      }

      // Merge: rotacionar só o token não pode apagar o client_id já gravado.
      const config = { ...(integration?.config ?? {}), ...preenchidos };
      const { error } = await supabase
        .from("org_integrations")
        .upsert(
          { organization_id: activeOrgId, provider, config, enabled: true },
          { onConflict: "organization_id,provider" },
        );
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: chaveQuery });
      setValores({});
      toast.success(`${nome} configurado!`);
    },
    onError: (err: Error) => toast.error(`Erro: ${err.message}`),
  });

  const syncMutation = useMutation({
    // A organização vai como variável para o aviso de uma não aparecer na outra.
    mutationFn: async (orgId: string | null) => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Nao autenticado");
      const res = await supabase.functions.invoke(funcao, {
        // `both` = enviar e puxar. Sem o pull a conta nova do CRM nunca é
        // contada e a tela não tem como avisar que ela ficou de fora.
        body: { org_id: orgId, action: "both" },
      });
      if (res.error) throw res.error;
      const corpo = res.data as RespostaSync | { error?: string };
      if ("error" in corpo && corpo.error) throw new Error(corpo.error);
      return corpo as RespostaSync;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: chaveQuery });
      toast.success(resumoSync(data));
      const falhaNaVolta = data.pull?.errors?.[0];
      if (falhaNaVolta) {
        toast.error(`Falha ao trazer do ${nome}: ${falhaNaVolta}`);
      }
    },
    onError: (err: Error) =>
      toast.error(`Erro de sincronizacao: ${err.message}`),
  });

  const isConfigured = !!integration?.config?.[campoObrigatorio];
  const podeSalvar = campos.some(
    (c) => (valores[c.chave] ?? "").trim().length > 0,
  );
  const semCorrespondente =
    syncMutation.variables === activeOrgId
      ? (syncMutation.data?.pull?.unmatched ?? 0)
      : 0;

  // Sem a leitura não dá para dizer se o CRM está configurado.
  if (isLoading) {
    return (
      <p role="status" className="text-xs text-muted-foreground">
        Carregando {nome}…
      </p>
    );
  }
  if (isError) {
    return (
      <DataError
        message={`Não foi possível carregar a conexão com o ${nome}.`}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl" aria-hidden="true">
            {emoji}
          </span>
          <div>
            <p className="text-sm font-medium text-foreground">{nome}</p>
            <p className="text-xs text-muted-foreground">{descricao}</p>
          </div>
        </div>
        {isConfigured ? (
          <Badge
            variant="outline"
            className="text-[10px] bg-success/10 text-success border-success/30"
          >
            Conectado
          </Badge>
        ) : (
          <Badge variant="outline" className="text-[10px]">
            Nao configurado
          </Badge>
        )}
      </div>

      {isConfigured && integration?.last_synced_at && (
        <p className="text-xs text-muted-foreground">
          Ultima sincronizacao:{" "}
          {new Date(integration.last_synced_at).toLocaleString("pt-BR")}
        </p>
      )}

      <div className="space-y-3">
        {campos.map((campo) => {
          const id = `${provider}-${campo.chave}`;
          const visivel = visiveis[campo.chave] ?? !campo.segredo;
          return (
            <div key={campo.chave} className="space-y-1">
              <label
                htmlFor={id}
                className="text-xs font-medium text-foreground"
              >
                {isConfigured && integration?.config?.[campo.chave]
                  ? `${campo.rotulo} (rotacionar)`
                  : campo.rotulo}
              </label>
              <div className="relative">
                <Input
                  id={id}
                  type={visivel ? "text" : "password"}
                  placeholder={
                    integration?.config?.[campo.chave]
                      ? "••••••••••••••••"
                      : campo.placeholder
                  }
                  value={valores[campo.chave] ?? ""}
                  onChange={(e) =>
                    setValores((v) => ({ ...v, [campo.chave]: e.target.value }))
                  }
                  className={cn("text-xs", campo.segredo && "pr-8")}
                />
                {campo.segredo && (
                  <button
                    type="button"
                    onClick={() =>
                      setVisiveis((v) => ({ ...v, [campo.chave]: !visivel }))
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    aria-label={visivel ? "Ocultar" : "Mostrar"}
                  >
                    {visivel ? (
                      <EyeOff className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <Eye className="h-3 w-3" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>
              {campo.dica && (
                <p className="text-[10px] text-muted-foreground">
                  {campo.dica}
                </p>
              )}
            </div>
          );
        })}
        <Button
          size="sm"
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending || !podeSalvar}
        >
          Salvar
        </Button>
        <p className="text-[10px] text-muted-foreground">{ajuda}</p>
      </div>

      {isConfigured && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => syncMutation.mutate(activeOrgId)}
          disabled={syncMutation.isPending}
          className="gap-2"
        >
          <RefreshCw
            className={cn(
              "h-3.5 w-3.5",
              syncMutation.isPending && "animate-spin",
            )}
            aria-hidden="true"
          />
          Sincronizar agora
        </Button>
      )}

      {semCorrespondente > 0 && (
        <p
          role="status"
          className="rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning"
        >
          {fraseSemCorrespondente(semCorrespondente)}
          {/* Não é o total: a volta só lê o que mudou desde `last_synced_at`. */}
          , entre as alteradas desde a sincronização anterior (na primeira, nos
          últimos 7 dias){" "}
          <span>
            {semCorrespondente === 1
              ? "Ela não é importada sozinha"
              : "Elas não são importadas sozinhas"}{" "}
            — decida no LUX quais trazer.
          </span>
        </p>
      )}
    </div>
  );
}
