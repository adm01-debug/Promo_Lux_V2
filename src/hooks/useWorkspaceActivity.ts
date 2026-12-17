import { useQuery } from "@tanstack/react-query";
import { db } from "@/integrations/supabase/withOrg";

/**
 * A-105: a atividade do workspace (convite criado, reenviado, revogado,
 * aceito; workspace criado ou renomeado) só existia na memória da aba — ao
 * recarregar sumia e outro admin nunca via. Agora vem da trilha de auditoria
 * (`audit_logs`), que o gatilho `trg_audit_organization_invites`
 * (20261217130000) e o gatilho já existente de `organizations` alimentam.
 *
 * Eventos de entrada/saída/papel de membro NÃO entram aqui: já têm painel
 * próprio e paginado em `MembershipAuditLog` (tabela `organization_members`).
 */
export type AcaoDoWorkspace =
  | "convite_criado"
  | "convite_revogado"
  | "convite_aceito"
  | "convite_expirado"
  | "convite_atualizado"
  | "workspace_criado"
  | "workspace_renomeado"
  | "workspace_atualizado";

export interface AtividadeDoWorkspace {
  id: string;
  created_at: string;
  acao: AcaoDoWorkspace;
  /** Quem fez, já resolvido para nome quando houver perfil. */
  autor: string | null;
  detalhe: string;
}

interface LinhaDeAuditoria {
  id: string;
  created_at: string;
  action: string;
  actor_id: string | null;
  table_name: string;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
}

const PAPEL: Record<string, string> = {
  admin: "Admin",
  manager: "Gerente",
  sdr: "SDR",
  viewer: "Viewer",
};

const texto = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v : null;

/** Classifica a linha e escreve o detalhe que a tela mostra. */
export function classificaAtividade(
  linha: Pick<
    LinhaDeAuditoria,
    "action" | "table_name" | "old_data" | "new_data"
  >,
): { acao: AcaoDoWorkspace; detalhe: string } | null {
  const antes = linha.old_data ?? {};
  const depois = linha.new_data ?? {};

  if (linha.table_name === "organization_invites") {
    const papel = PAPEL[String(depois.role ?? antes.role ?? "")] ?? "convidado";
    if (linha.action === "create") {
      return { acao: "convite_criado", detalhe: `Convite de ${papel} gerado.` };
    }
    if (linha.action === "delete") {
      return {
        acao: "convite_revogado",
        detalhe: `Convite de ${papel} apagado.`,
      };
    }
    if (depois.revoked === true && antes.revoked !== true) {
      return {
        acao: "convite_revogado",
        detalhe: `Convite de ${papel} cancelado.`,
      };
    }
    if (texto(depois.accepted_at) && !texto(antes.accepted_at)) {
      return { acao: "convite_aceito", detalhe: `Convite de ${papel} aceito.` };
    }
    return {
      acao: "convite_atualizado",
      detalhe: `Convite de ${papel} alterado.`,
    };
  }

  if (linha.table_name === "organizations") {
    const nomeNovo = texto(depois.name);
    const nomeAntigo = texto(antes.name);
    if (linha.action === "create") {
      return {
        acao: "workspace_criado",
        detalhe: `Workspace "${nomeNovo ?? "sem nome"}" criado.`,
      };
    }
    if (nomeNovo && nomeAntigo && nomeNovo !== nomeAntigo) {
      return {
        acao: "workspace_renomeado",
        detalhe: `Nome alterado de "${nomeAntigo}" para "${nomeNovo}".`,
      };
    }
    return {
      acao: "workspace_atualizado",
      detalhe: "Dados do workspace alterados.",
    };
  }

  return null;
}

export function useWorkspaceActivity(orgId: string | null, limite = 12) {
  return useQuery({
    queryKey: ["workspace-activity", orgId, limite],
    enabled: !!orgId,
    queryFn: async (): Promise<AtividadeDoWorkspace[]> => {
      const { data, error } = await db
        .from("audit_logs")
        .select(
          "id, created_at, action, actor_id, table_name, old_data, new_data",
        )
        .eq("organization_id", orgId!)
        .in("table_name", ["organization_invites", "organizations"])
        .order("created_at", { ascending: false })
        .limit(limite);
      if (error) throw error;

      const linhas = (data ?? []) as unknown as LinhaDeAuditoria[];
      const classificadas = linhas
        .map((l) => ({ linha: l, classe: classificaAtividade(l) }))
        .filter(
          (
            x,
          ): x is {
            linha: LinhaDeAuditoria;
            classe: NonNullable<ReturnType<typeof classificaAtividade>>;
          } => !!x.classe,
        );

      const autores = Array.from(
        new Set(
          classificadas
            .map((x) => x.linha.actor_id)
            .filter((x): x is string => !!x),
        ),
      );
      const nomes = new Map<string, string>();
      if (autores.length > 0) {
        const { data: perfis } = await db
          .from("profiles")
          .select("id, full_name")
          .in("id", autores);
        for (const p of (perfis ?? []) as Array<{
          id: string;
          full_name: string | null;
        }>) {
          if (p.full_name?.trim()) nomes.set(p.id, p.full_name.trim());
        }
      }

      return classificadas.map(({ linha, classe }) => ({
        id: linha.id,
        created_at: linha.created_at,
        acao: classe.acao,
        autor: linha.actor_id
          ? (nomes.get(linha.actor_id) ?? `${linha.actor_id.slice(0, 8)}…`)
          : null,
        detalhe: classe.detalhe,
      }));
    },
  });
}
