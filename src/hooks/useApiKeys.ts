import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { traduzirErroTecnico } from "@/lib/mensagensDeErro";
import { useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { useAuth } from "@/contexts/auth-context";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { toast } from "@/lib/aviso";
import { exigirLinhaGravada } from "@/lib/write-guard";
import {
  LIMITE_REQUISICOES_POR_HORA,
  calcularConsumoDaChave,
  type ConsumoDaChave,
  type JanelaDeRateLimit,
} from "@/lib/apiRateLimit";

export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  last_used_at: string | null;
  expires_at: string | null;
  active: boolean;
  created_at: string;
}

export async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** `lux_` + 64 hex. Compartilhada com o BI embutido (mesmo formato de credencial). */
export function generateKey(): { full: string; prefix: string } {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
  const full = `lux_${hex}`;
  return { full, prefix: full.slice(0, 11) }; // "lux_" + 7 chars
}

export function useApiKeys() {
  const { user } = useAuth();
  const { activeOrgId } = useActiveOrganization();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["api_keys", user?.id, activeOrgId],
    enabled: !!user && !!activeOrgId,
    queryFn: async () => {
      const { data, error } = await db
        .from("api_keys")
        .select("id,name,prefix,scopes,last_used_at,expires_at,active,created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ApiKey[];
    },
  });

  const createKey = useMutation({
    mutationFn: async (input: { name: string; scopes: string[]; expires_at?: string | null }) => {
      const { full, prefix } = generateKey();
      const key_hash = await sha256Hex(full);
      const { error } = await db.from("api_keys").insert({
        name: input.name,
        prefix,
        key_hash,
        scopes: input.scopes,
        expires_at: input.expires_at ?? null,
      });
      if (error) throw error;
      return { full };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["api_keys", user?.id] }),
    onError: (e: Error) => toast.error("Erro ao criar chave", { description: traduzirErroTecnico(e) }),
  });

  const revokeKey = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await db.from("api_keys").update({ active: false }).eq("id", id).select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "Só administradores podem revogar chaves.");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["api_keys", user?.id] });
      toast.success("Chave revogada");
    },
    onError: (e: Error) => toast.error("Não foi possível revogar a chave", { description: traduzirErroTecnico(e) }),
  });

  const deleteKey = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await db.from("api_keys").delete().eq("id", id).select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "Só administradores podem excluir chaves.");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["api_keys", user?.id] });
      toast.success("Chave excluída");
    },
    onError: (e: Error) => toast.error("Não foi possível excluir a chave", { description: traduzirErroTecnico(e) }),
  });

  return { ...query, createKey, revokeKey, deleteKey };
}

/**
 * Consumo da API pública por chave nas últimas 24 h.
 *
 * `api_rate_limits` não tem `organization_id` (o escopo é a própria chave), por
 * isso a leitura vai direto no cliente Supabase em vez do `db` com escopo de
 * organização. A RLS entrega apenas as linhas das chaves do usuário logado.
 */
export function useApiKeyRateUsage(keyIds: string[], limitePorHora?: number) {
  const desde = useMemo(() => {
    const d = new Date();
    d.setHours(d.getHours() - 24);
    return d;
  }, []);

  return useQuery({
    queryKey: ["api_key_rate_usage", keyIds.join(","), desde.toISOString(), limitePorHora ?? null],
    enabled: keyIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("api_rate_limits")
        .select("api_key_id,window_start,count")
        .in("api_key_id", keyIds)
        .gte("window_start", desde.toISOString());
      if (error) throw error;

      const porChave = new Map<string, JanelaDeRateLimit[]>();
      for (const linha of (data ?? []) as JanelaDeRateLimit[]) {
        const lista = porChave.get(linha.api_key_id) ?? [];
        lista.push(linha);
        porChave.set(linha.api_key_id, lista);
      }

      const agora = new Date();
      const consumo = new Map<string, ConsumoDaChave>();
      for (const [id, janelas] of porChave) {
        consumo.set(id, calcularConsumoDaChave(janelas, agora, limitePorHora));
      }
      return consumo;
    },
  });
}


/**
 * Plano e teto efetivo da API pública da organização (gap G4).
 *
 * Quem decide o teto ? o banco (`api_org_quota`: override > plano > 600); a tela
 * só exibe. `minha_quota_api` resolve a organização pelo usuário logado e devolve
 * `null` quando não há vínculo -- aí o painel cai no padrão de 600/h.
 */
export interface QuotaDaApi {
  plan_slug: string | null;
  plan_name: string | null;
  limite_por_hora: number;
  override_aplicado: boolean;
}

export function useQuotaDaApi() {
  const { activeOrgId } = useActiveOrganization();

  return useQuery({
    queryKey: ["api_quota", activeOrgId],
    enabled: !!activeOrgId,
    staleTime: 60_000,
    queryFn: async (): Promise<QuotaDaApi> => {
      const { data, error } = await supabase.rpc("minha_quota_api");
      if (error) throw error;
      const linha = (Array.isArray(data) ? data[0] : data) as
        | Partial<QuotaDaApi>
        | undefined;
      return {
        plan_slug: linha?.plan_slug ?? null,
        plan_name: linha?.plan_name ?? null,
        limite_por_hora: linha?.limite_por_hora ?? LIMITE_REQUISICOES_POR_HORA,
        override_aplicado: linha?.override_aplicado ?? false,
      };
    },
  });
}
