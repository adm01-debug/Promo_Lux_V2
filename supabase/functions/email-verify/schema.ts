/**
 * Contrato de entrada do `email-verify`.
 *
 * O schema zod já existia dentro de `index.ts` (`EmailVerifySchema`, com o
 * `.refine` de "email ou permutar+contact_id"); aqui ele só muda de arquivo,
 * campo a campo igual, para o endpoint passar a responder a falha de validação
 * no formato único de 422 em vez do
 * `400 { error: "Input inválido", details: <flatten do zod> }`.
 *
 * Nada no que é aceito muda: os padrões (`check_mx` true, `check_smtp` false,
 * `permutar` false) e a regra do `.refine` seguem iguais. Muda só o corpo e o
 * status da recusa — a mensagem do `.refine` vira um item de `fields` no campo
 * `(corpo)`, que é onde ela se aplica.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const EmailVerifySchema = z
  .object({
    email: z.string().email("Endereço de email inválido").optional(),
    check_mx: z.boolean().optional().default(true),
    // Sondagem SMTP e opt-in: depende de a porta 25/587 estar liberada na saida
    // da funcao e custa ~1-3s por endereco.
    check_smtp: z.boolean().optional().default(false),
    organization_id: z.string().uuid().optional(),
    // Quando informado, o resultado e gravado no contato. Sem isso a verificacao
    // so aparece na tela e o bounce continua acontecendo no proximo disparo.
    contact_id: z.string().uuid().optional(),
    // PoC C: com `permutar: true` e sem `email`, gera candidatos a partir de
    // nome + dominio do contato e sonda um por um ate achar o entregavel.
    permutar: z.boolean().optional().default(false),
  })
  .refine(
    (b) => b.email !== undefined || (b.permutar && b.contact_id !== undefined),
    {
      message: "Informe email, ou permutar=true com contact_id",
    },
  );

export type EmailVerifySchema = z.infer<typeof EmailVerifySchema>;
