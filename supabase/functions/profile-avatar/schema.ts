/**
 * Contrato de entrada do `profile-avatar`.
 *
 * Antes a validação era uma escada de `if` com um status e um código próprios
 * por campo: 400 `action_invalida` (`index.ts:71`), 415 `tipo_nao_suportado`
 * (`index.ts:74`) e 400 `arquivo_ausente` (`index.ts:76`). Três respostas
 * diferentes para a mesma coisa — "o corpo não está no contrato" — e nenhuma
 * dizia o nome do campo num formato estável.
 *
 * O contrato é uma união discriminada por `action`, que é o que o handler já
 * fazia na marra: `remove` não lê mais nada do corpo; `upload` exige
 * `contentType` e `base64`.
 *
 * Preservado: tudo que depende dos BYTES continua no `index.ts`, porque só dá
 * para verificar depois de decodificar — base64 ilegível (400 `base64_invalido`),
 * arquivo vazio (400), acima de 2 MiB (413 `arquivo_muito_grande`) e assinatura
 * que não bate com o tipo declarado (415 `conteudo_nao_confere_com_tipo`).
 *
 * Mudança de comportamento declarada: `action`, `contentType` e `base64` fora
 * do contrato agora são 422 (eram 400 e 415). O chamador é
 * `src/components/lux/settings/AvatarUploader.tsx:91,118`, que manda sempre
 * `{action:"upload", contentType, base64}` ou `{action:"remove"}` e já filtra
 * formato e tamanho antes de chamar.
 */

import { z } from "https://esm.sh/zod@3.23.8";

/** Tipo MIME aceito -> extensão gravada no bucket. Fonte única da lista. */
export const TIPOS = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
} as const;

export type TipoAceito = keyof typeof TIPOS;

const CONTENT_TYPES = Object.keys(TIPOS) as [TipoAceito, ...TipoAceito[]];

export const EntradaAvatar = z.discriminatedUnion("action", [
  z.object({ action: z.literal("remove") }),
  z.object({
    action: z.literal("upload"),
    contentType: z.enum(CONTENT_TYPES),
    base64: z.string().min(1),
  }),
]);

export type EntradaAvatar = z.infer<typeof EntradaAvatar>;
