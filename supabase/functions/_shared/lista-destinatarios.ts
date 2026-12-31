// Leitura da agenda de contatos para alimentar uma campanha.
//
// Achado: a tabela `campaign_recipients` tinha RLS de leitura/escrita para a
// organizacao, e o motor de envio (`campaign-dispatch`) processava o que
// estivesse la — mas nada no produto inseria um destinatario. A tela de
// campanhas so pedia "prospects: 50", um numero solto: o botao "Enviar agora"
// sempre respondia "Sem destinatarios pendentes". Aqui fica a regra de quem
// pode receber, isolada do componente para ser testavel.
//
// Regras (LGPD e entregabilidade):
//   - so contato ATIVO (sem `deleted_at`), com e-mail com cara de e-mail;
//   - e-mail em lista de supressao (descadastro/bounce/reclamacao) fica FORA;
//   - e-mail que o servidor do destinatario recusou (email-verify: 'invalido'
//     ou 'inexistente' em lusha_contacts) fica FORA — contato nunca verificado
//     (status nulo) NAO e bloqueado (decisao D20: sem SMTP, so prova DNS).
//   - empresa excluida (soft delete) fica FORA, mesmo que o contato esteja ativo;
//   - o mesmo e-mail entra UMA vez (duas linhas em stakeholders com o mesmo
//     endereco fariam o prospect receber tudo em dobro).

/** Linha minima de `stakeholders` usada na montagem. */
export interface ContatoElegivel {
  id: string;
  organization_id: string;
  full_name: string;
  email: string | null;
  company_id: string | null;
  deleted_at: string | null;
}

export interface EmpresaElegivel {
  id: string;
  name: string;
  deleted_at: string | null;
}

/** Destinatario pronto para insert em `campaign_recipients`. */
export interface NovoDestinatario {
  organization_id: string;
  email: string;
  full_name: string;
  company_id: string | null;
  stakeholder_id: string;
}

export interface ResultadoMontagem {
  destinatarios: NovoDestinatario[];
  /** Contatos lidos que ficaram de fora, por motivo (para informar na tela). */
  ignorados: {
    semEmail: number;
    suprimido: number;
    emailRecusado: number;
    empresaExcluida: number;
    duplicado: number;
  };
}

/** Aceita apenas endereco com formato plausivel (mesma regra da tela de supressoes). */
export function emailValido(email: string | null | undefined): boolean {
  if (!email) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Monta a lista de destinatarios a partir dos contatos, das empresas e da lista
 * de e-mails suprimidos. Tudo que entra aqui ja veio filtrado por
 * `organization_id` na consulta — a funcao nao assume nada sobre tenancy.
 */
export function montarDestinatarios(
  contatos: ContatoElegivel[],
  empresas: EmpresaElegivel[],
  emailsSuprimidos: Iterable<string>,
  emailsRecusados: Iterable<string> = [],
): ResultadoMontagem {
  const suprimidos = new Set(Array.from(emailsSuprimidos, (e) => e.trim().toLowerCase()));
  const recusados = new Set(Array.from(emailsRecusados, (e) => e.trim().toLowerCase()));
  const empresasFora = new Set(
    empresas.filter((e) => e.deleted_at !== null).map((e) => e.id),
  );
  const jaIncluidos = new Set<string>();
  const contagens = { semEmail: 0, suprimido: 0, emailRecusado: 0, empresaExcluida: 0, duplicado: 0 };
  const destinatarios: NovoDestinatario[] = [];

  for (const contato of contatos) {
    if (contato.deleted_at !== null) continue;
    const email = contato.email?.trim().toLowerCase() ?? "";
    if (!emailValido(email)) {
      contagens.semEmail += 1;
      continue;
    }
    if (suprimidos.has(email)) {
      contagens.suprimido += 1;
      continue;
    }
    if (recusados.has(email)) {
      contagens.emailRecusado += 1;
      continue;
    }
    if (contato.company_id && empresasFora.has(contato.company_id)) {
      contagens.empresaExcluida += 1;
      continue;
    }
    if (jaIncluidos.has(email)) {
      contagens.duplicado += 1;
      continue;
    }
    jaIncluidos.add(email);
    destinatarios.push({
      organization_id: contato.organization_id,
      email,
      full_name: contato.full_name?.trim() || email,
      company_id: contato.company_id,
      stakeholder_id: contato.id,
    });
  }

  return { destinatarios, ignorados: contagens };
}
