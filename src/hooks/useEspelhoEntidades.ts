import { useQuery } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/auth-context";
import { usePermissions } from "@/hooks/usePermissions";

/**
 * Leitura do espelho de fornecedores, transportadoras e seus contatos.
 *
 * A verdade é do Singu (ver `docs/estado/06-fontes-de-entidades.md`): o LUX
 * apenas copia. Por isso a tela é somente leitura — nada aqui escreve no
 * espelho, e o banco não concede INSERT/UPDATE/DELETE para o papel do
 * navegador (migration 20261207260000).
 *
 * As tabelas `mirror_*` não têm `organization_id` (o espelho é global) e a RLS
 * libera só administrador, então a leitura usa `supabase.from` cru em vez do
 * wrapper `db`, que recusaria tabela fora do registry multi-tenant.
 */

export type EspelhoEntidade = "fornecedor" | "transportadora";

export interface EspelhoOrigem {
  key: string;
  label: string;
  last_synced_at: string | null;
  last_status: "ok" | "parcial" | "falha" | null;
  last_message: string | null;
  last_rows: number | null;
}

export interface FornecedorEspelho {
  id: string;
  name: string;
  trade_name: string | null;
  cnpj: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  categoria: string | null;
  tipo_fornecedor: string | null;
  homologado: boolean;
  data_homologacao: string | null;
  score_geral: number | null;
  prazo_entrega_medio: string | null;
  pedido_minimo: string | null;
  forma_pagamento: string | null;
  prazo_pagamento: string | null;
  tem_integracao: boolean;
  synced_at: string;
  removed_at: string | null;
}

export interface TransportadoraEspelho {
  id: string;
  name: string;
  trade_name: string | null;
  cnpj: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  tipo_transporte: string | null;
  estados_atendidos: string | null;
  cidades_atendidas: string | null;
  tipo_frete: string | null;
  transportadora_validada: boolean;
  homologado: boolean;
  score_geral: number | null;
  observacoes: string | null;
  synced_at: string;
  removed_at: string | null;
}

export interface ContatoEspelho {
  id: string;
  company_id: string;
  entity_kind: EspelhoEntidade | null;
  full_name: string;
  email: string | null;
  phone: string | null;
  cargo: string | null;
  departamento: string | null;
  synced_at: string;
  removed_at: string | null;
}

export interface ColaboradorEspelho {
  id: string;
  full_name: string;
  email: string | null;
  cargo: string | null;
  departamento: string | null;
  status: string | null;
  data_admissao: string | null;
  synced_at: string;
  removed_at: string | null;
}

const COLUNAS_FORNECEDOR =
  "id,name,trade_name,cnpj,email,phone,website,categoria,tipo_fornecedor,homologado,data_homologacao,score_geral,prazo_entrega_medio,pedido_minimo,forma_pagamento,prazo_pagamento,tem_integracao,synced_at,removed_at";

const COLUNAS_TRANSPORTADORA =
  "id,name,trade_name,cnpj,email,phone,website,tipo_transporte,estados_atendidos,cidades_atendidas,tipo_frete,transportadora_validada,homologado,score_geral,observacoes,synced_at,removed_at";

const COLUNAS_CONTATO =
  "id,company_id,entity_kind,full_name,email,phone,cargo,departamento,synced_at,removed_at";

const COLUNAS_COLABORADOR =
  "id,full_name,email,cargo,departamento,status,data_admissao,synced_at,removed_at";

/** Linhas que a origem apagou continuam no espelho com `removed_at`. */
const soAtivos = <T extends { removed_at: string | null }>(rows: T[] | null) =>
  (rows ?? []).filter((r) => r.removed_at === null);

/**
 * Erro que o PostgREST devolve quando a tabela ainda não existe: acontece
 * enquanto a migration do espelho não foi aplicada em produção. Diferenciar
 * isso de uma falha comum evita "sem dados" enganoso — o administrador vê que
 * falta aplicar a migration.
 */
export const ESPELHO_NAO_CRIADO = "42P01";
export const ESPELHO_NAO_CRIADO_POSTGREST = "PGRST205";

export const espelhoAindaNaoExiste = (erro: { code?: string } | null): boolean =>
  !!erro && (erro.code === ESPELHO_NAO_CRIADO || erro.code === ESPELHO_NAO_CRIADO_POSTGREST);

/**
 * As tabelas `mirror_*` nascem em `20261207260000_espelho_contatos_da_origem.sql`
 * e só passam a existir na produção depois de a migration ser aplicada. Até lá
 * `types.ts` (gerado do banco) não as conhece — daí o client sem o tipo
 * `Database` aqui, em vez de editar um arquivo gerado à mão.
 */
const mirror = supabase as unknown as SupabaseClient;

export function useEspelhoEntidades() {
  const { user } = useAuth();
  const { isAdmin } = usePermissions();

  const query = useQuery({
    queryKey: ["espelho-entidades"],
    enabled: !!user && isAdmin,
    staleTime: 60_000,
    queryFn: async () => {
      const [origens, fornecedores, transportadoras, contatos, colaboradores] = await Promise.all([
        mirror
          .from("mirror_origins")
          .select("key,label,last_synced_at,last_status,last_message,last_rows"),
        mirror.from("mirror_suppliers").select(COLUNAS_FORNECEDOR).order("name"),
        mirror.from("mirror_carriers").select(COLUNAS_TRANSPORTADORA).order("name"),
        mirror.from("mirror_contacts").select(COLUNAS_CONTATO).order("full_name"),
        mirror.from("mirror_employees").select(COLUNAS_COLABORADOR).order("full_name"),
      ]);

      const erro =
        origens.error ?? fornecedores.error ?? transportadoras.error ?? contatos.error ?? colaboradores.error;
      if (erro) throw erro;

      return {
        origens: (origens.data ?? []) as EspelhoOrigem[],
        fornecedores: soAtivos(fornecedores.data as unknown as FornecedorEspelho[] | null),
        transportadoras: soAtivos(
          transportadoras.data as unknown as TransportadoraEspelho[] | null,
        ),
        contatos: soAtivos(contatos.data as unknown as ContatoEspelho[] | null),
        colaboradores: soAtivos(colaboradores.data as unknown as ColaboradorEspelho[] | null),
      };
    },
  });

  return {
    ...query,
    isAdmin,
    apenasLeitura: true as const,
  };
}