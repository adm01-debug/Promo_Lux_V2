/** Mensagem de erro das gravações de etapa do funil (`deal_stages`). */
export function mensagemDeErroDeEtapa(erro: unknown): string {
  const mensagem = erro instanceof Error ? erro.message : String(erro ?? "");
  if (mensagem.includes("deal_stages_org_nome_uk") || /duplicate key/i.test(mensagem)) {
    return "Já existe um estágio com esse nome no funil desta organização.";
  }
  // deals.stage_id é ON DELETE RESTRICT: remover etapa em uso é recusado pelo banco.
  if (mensagem.includes("deals_stage_id_fkey") || /foreign key/i.test(mensagem)) {
    return "Este estágio ainda tem negócios. Mova-os para outro estágio antes de remover.";
  }
  return mensagem;
}