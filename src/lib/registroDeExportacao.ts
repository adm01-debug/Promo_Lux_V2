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
