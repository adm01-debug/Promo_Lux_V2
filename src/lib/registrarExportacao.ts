import { supabase } from "@/integrations/supabase/client";
import { getActiveOrgId } from "@/integrations/supabase/withOrg";
import { reportarErroNoNavegador } from "./reportarErroNoNavegador";

/**
 * E177: grava em `audit_logs` quem baixou qual planilha e quantas linhas (nunca o
 * conteudo). Nao bloqueia o download: se o registro falhar, o erro aparece no painel de erros.
 */
export function registrarExportacao(arquivo: string, linhas?: number): void {
  const falhou = (erro: unknown) =>
    reportarErroNoNavegador("registrarExportacao: download nao registrado", erro);
  try {
    const orgId = getActiveOrgId();
    if (!orgId) return;
    // Nome da tela = nome do arquivo sem extensão nem carimbo de data.
    const tela = arquivo
      .replace(/\.\w+$/, "")
      .replace(/[-_]?\d{4}-?\d{2}-?\d{2}.*$/, "");
    void Promise.resolve(
      supabase.rpc("registrar_exportacao", {
        _org_id: orgId,
        _tela: tela,
        _linhas: linhas,
      }),
    )
      .then(({ error }) => {
        if (error) falhou(error);
      })
      .catch(falhou);
  } catch (erro) {
    falhou(erro);
  }
}
