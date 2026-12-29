/**
 * Contrato de entrada do `ai-agent`.
 *
 * O schema já existia em `index.ts:59-63`, mas a falha saía como
 * `400 { error: "Invalid input", details: <flatten do zod> }`
 * (`index.ts:163-166`): o formato de `details` muda entre versões da biblioteca
 * e não traz código estável por campo. Aqui ele passa a responder no 422 único.
 *
 * Mudança de comportamento declarada: corpo que não é JSON (ou `GET` com JWT
 * válido, que chegava em `await req.json()` sem guarda) virava 500 com a
 * mensagem crua do runtime pelo catch global (`index.ts:317-324`) — agora é 400
 * `json_invalido`. Nenhum limite novo: `message` e `organization_id` mantêm
 * exatamente as restrições que já estavam no código.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const MessageSchema = z.object({
  message: z
    .string()
    .min(1, "Message is required")
    .max(2000, "Message too long"),
  /** Organização ativa da tela; sem ela o contexto cai para a org padrão do usuário. */
  organization_id: z.string().uuid().optional(),
});

export type MessageSchema = z.infer<typeof MessageSchema>;
