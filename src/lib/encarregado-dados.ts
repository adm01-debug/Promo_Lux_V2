/**
 * Encarregado (DPO) pelo tratamento de dados pessoais — art. 41, §1 da LGPD.
 * Fonte única para a página `/privacidade`; o mesmo dado está em `docs/LGPD.md` §1.
 */
export const ENCARREGADO = {
  nome: "Abner",
  email: "ti@promobrindes.com.br",
  // O dominio lux-ai.com.br nao resolve (mesmo motivo documentado em
  // `src/lib/helpLinks.ts`): a politica de privacidade publicava um canal de
  // contato que nao entrega. Usa o mesmo endereco do e-mail do DPO.
  canalPublico: "ti@promobrindes.com.br",
} as const;
