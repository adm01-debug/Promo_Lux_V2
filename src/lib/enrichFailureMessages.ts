/**
 * Resumo em PT-BR do motivo de um enriquecimento por CNPJ não ter concluído
 * (etapa 269/270 do plano de QA).
 *
 * A fila `cnpj_enrich_queue` guarda `status` e `last_error` cru, que vem do
 * provedor (CNPJá) ou do próprio worker. A tela NUNCA mostra esse texto: ele
 * pode conter URL com parâmetro, corpo de resposta e detalhe de infraestrutura.
 * Aqui ele é traduzido para causa + próximo passo.
 *
 * Mesmo espírito de `src/lib/emailErrorMessages.ts`: padrões específicos antes
 * dos genéricos, primeiro match vence, e sempre há um fallback.
 */

export type EnrichFailureSeverity = "warning" | "error";

export interface EnrichFailureInfo {
  /** Título curto para o badge (≤ 28 chars). */
  title: string;
  /** Causa provável, em linguagem de negócio. */
  description: string;
  /** O que o usuário pode fazer agora. */
  actionHint: string;
  severity: EnrichFailureSeverity;
}

const NOT_FOUND: EnrichFailureInfo = {
  title: "CNPJ não encontrado",
  description: "A base oficial não retornou nenhuma empresa para este CNPJ.",
  actionHint: "Confira o número na empresa; se estiver certo, o registro pode ser recente ou baixado.",
  severity: "warning",
};

const PATTERNS: Array<{ match: RegExp; info: EnrichFailureInfo }> = [
  {
    match: /not_found|404|no.?such|sem registro/i,
    info: NOT_FOUND,
  },
  {
    match: /invalid|malformed|check.?digit|d[ií]gito|14 d[ií]gitos|formato/i,
    info: {
      title: "CNPJ fora do padrão",
      description:
        "O CNPJ gravado na empresa não tem 14 dígitos válidos, então nunca casa com a base de consulta.",
      actionHint: "Corrija o CNPJ no cadastro da empresa e peça o enriquecimento de novo.",
      severity: "error",
    },
  },
  {
    match: /rate.?limit|429|too many requests|limite/i,
    info: {
      title: "Limite do provedor",
      description: "O limite de consultas por minuto do provedor foi atingido.",
      actionHint: "O sistema tenta de novo sozinho; aumente o limite configurando a chave privada.",
      severity: "warning",
    },
  },
  {
    match: /unauthorized|forbidden|401|403|api.?key|credential|chave/i,
    info: {
      title: "Credencial recusada",
      description: "O provedor recusou a credencial configurada para a consulta.",
      actionHint: "Revise a chave do CNPJá nesta tela e salve-a novamente.",
      severity: "error",
    },
  },
  {
    match: /timeout|timed.?out|abort|econnreset|network|fetch failed|socket/i,
    info: {
      title: "Provedor indisponível",
      description: "A consulta não completou por instabilidade de rede ou do provedor.",
      actionHint: "Nada a fazer: a fila repete automaticamente até esgotar as tentativas.",
      severity: "warning",
    },
  },
  {
    match: /5\d\d|server error|bad gateway|unavailable/i,
    info: {
      title: "Erro no provedor",
      description: "O provedor respondeu com erro próprio à consulta.",
      actionHint: "Aguarde a próxima tentativa automática antes de insistir manualmente.",
      severity: "warning",
    },
  },
  {
    match: /poll_timeout|max.?attempts|esgot/i,
    info: {
      title: "Tentativas esgotadas",
      description: "A fila tentou o número máximo de vezes e desistiu deste CNPJ.",
      actionHint: "Confira o CNPJ e solicite o enriquecimento novamente pela tela da empresa.",
      severity: "error",
    },
  },
];

const FALLBACK: EnrichFailureInfo = {
  title: "Falha no enriquecimento",
  description: "A consulta não concluiu e o motivo informado não é reconhecido.",
  actionHint: "Tente novamente; se repetir, acione o suporte informando o CNPJ.",
  severity: "error",
};

/**
 * Traduz o par (status, último erro) da fila em motivo apresentável.
 *
 * @param status  valor de `cnpj_enrich_queue.status`.
 * @param lastError texto cru de `cnpj_enrich_queue.last_error` — nunca exibido.
 */
export function describeEnrichFailure(
  status: string | null | undefined,
  lastError: string | null | undefined,
): EnrichFailureInfo {
  if (status === "not_found") return NOT_FOUND;
  const raw = (lastError ?? "").trim();
  if (raw) {
    const hit = PATTERNS.find((p) => p.match.test(raw));
    if (hit) return hit.info;
    return FALLBACK;
  }
  if (status === "failed") return FALLBACK;
  return {
    title: "Ainda na fila",
    description: "A consulta foi aceita e aguarda a próxima janela de processamento.",
    actionHint: "Nenhuma ação necessária; acompanhe por esta tela.",
    severity: "warning",
  };
}
