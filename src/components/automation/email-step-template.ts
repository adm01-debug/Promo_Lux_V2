import type { EmailTemplate } from "@/hooks/useEmailTemplates";
import type { SequenceStep } from "@/components/lux/campaigns/CampaignFormFields";

/**
 * Conteudo do passo de e-mail a partir de um template da biblioteca.
 * Guarda a referencia (`template_id`/`template_name`) e copia assunto/corpo para o
 * `config`, que e o que o motor de execucao le — assim o passo funciona sem
 * depender de nova leitura do template em tempo de envio.
 */
export function configDoPassoDeEmail(
  template: Pick<EmailTemplate, "id" | "name" | "subject" | "body">,
  sequence: SequenceStep[] = [],
): Record<string, unknown> {
  const primeiroPasso = sequence[0];
  return {
    subject: template.subject ?? primeiroPasso?.subject ?? "",
    body: template.body ?? primeiroPasso?.body ?? "",
    template_id: template.id,
    template_name: template.name,
  };
}
