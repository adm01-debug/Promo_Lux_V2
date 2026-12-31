/**
 * E177 / E090: rastro de quem baixou planilha.
 *
 * A função `registrar_exportacao(uuid, text, integer)` grava em `audit_logs`
 * o ator, a empresa, a tela e o número de linhas — nunca o conteúdo. Quem
 * confere "nenhuma informação sai do sistema" precisa desse rastro para
 * saber o que saiu e por quem; sem ele, o download é invisível.
 *
 * Regra de ouro: auditoria não pode impedir o trabalho. Se o registro falhar
 * (rede, função ausente em banco antigo, usuário sem vínculo), o download
 * segue e o erro vai para o console. Bloquear o download por falha de
 * auditoria transformaria um problema de rastro em um usuário sem o arquivo.
 */
import { supabase } from "@/integrations/supabase/client";
import { getActiveOrgId } from "@/integrations/supabase/withOrg";
import { avisarNoConsole } from "@/lib/consoleDeErro";

export type RegistroDeExportacao = {
  /** Tela ou rotina que gerou o arquivo, ex.: "Monitoramento / Execuções". */
  tela: string;
  /** Número de linhas exportadas; omitido quando não se sabe. */
  linhas?: number;
};

/**
 * E090: trava de saída de dado.
 *
 * O rastro da E177 dizia quem baixou, mas não impedia nada — a planilha saía
 * igual. Enquanto o dono não decidir quais telas podem exportar, o desfecho do
 * arquivo passa por aqui: sem liberação explícita (variável de ambiente do
 * build, servida só pela tela que o dono liberar), nada sai.
 *
 * A trava é "quebrada por configuração", não por código: para liberar, o dono
 * informa a lista de telas em `VITE_TELAS_EXPORTACAO_LIBERADAS`. Nenhuma tela
 * solta a trava sozinha.
 */
const TELAS_LIBERADAS: ReadonlySet<string> = new Set(
  (import.meta.env.VITE_TELAS_EXPORTACAO_LIBERADAS ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean),
);

/** Texto único mostrado ao usuário quando a exportação está desligada. */
export const AVISO_EXPORTACAO_DESLIGADA =
  "A exportação de planilhas está desligada: nenhuma informação sai do sistema. Fale com o administrador.";

/**
 * `true` quando a tela informada pode gerar arquivo.
 *
 * O curinga `*` libera todas as telas de uma vez — usado nos testes que
 * exercitam o caminho liberado; em producao a lista traz nomes de tela.
 */
export function exportacaoLiberada(tela: string): boolean {
  return TELAS_LIBERADAS.has("*") || TELAS_LIBERADAS.has(tela.trim());
}

/** Avisa o usuário, sem depender de a tela ter toast montado. */
export function avisarExportacaoDesligada(): void {
  void import("@/hooks/use-toast").then(({ toast }) =>
    toast({ title: "Exportação desligada", description: AVISO_EXPORTACAO_DESLIGADA, variant: "destructive" }),
  );
}

/** Grava o rastro. Nunca lança: o download nunca depende daqui. */
export async function registrarDownload({ tela, linhas }: RegistroDeExportacao): Promise<void> {
  const orgId = getActiveOrgId();
  // Sem empresa ativa não há a quem atribuir o download; sem empresa não há
  // dado dela vazando, porque a tela também não carrega dado sem empresa.
  if (!orgId) return;
  try {
    const linhasValidas =
      typeof linhas === "number" && Number.isFinite(linhas) ? Math.max(0, Math.trunc(linhas)) : undefined;
    const { error } = await supabase.rpc("registrar_exportacao", {
      _org_id: orgId,
      _tela: tela,
      // `undefined` deixa o parâmetro no padrão do banco (null = desconhecida).
      // O cliente tipado do Supabase não aceita `null` explícito aqui.
      _linhas: linhasValidas,
    });
    if (error) avisarNoConsole("query", "registrar_exportacao", error);
  } catch (e) {
    avisarNoConsole("query", "registrar_exportacao", e);
  }
}
