import { reportarErro } from "./reportarErro";

/**
 * Registro de erro do navegador (I07-11 / E197).
 *
 * Em desenvolvimento, o detalhe completo vai para o console — é ali que ele
 * serve para depurar. Em produção o console fica limpo e o erro segue para a
 * edge `error-report` pelo mesmo caminho de `reportarErro`, sem stack nem dado
 * pessoal trafegando pela tela do cliente.
 *
 * Não use `console.*` direto em `src/` fora deste arquivo e desta lista de
 * exceções deliberadas (o CI confere em `security-scan`, passo inserido na E197):
 *   - `src/main.tsx` handlers globais, primeiro ponto de captura
 *   - `src/lib/validarEnv.ts` erro de configuração antes do app existir
 *   - `src/lib/orgErrorHandler.ts` diagnóstico de erro de organização
 *   - `src/components/lux/ErrorBoundary.tsx` e
 *     `src/components/lux/lusha/OracleV2ErrorBoundary.tsx` reagir a erro de render
 *   - `src/test` e `__tests__` ambientes de teste
 */
export function reportarErroNoNavegador(origem: string, erro: unknown): void {
  if (import.meta.env.DEV) {
    console.warn(`[${origem}]`, erro);
    return;
  }
  // `Origem` em `reportarErro` é um conjunto fechado (error, unhandledrejection,
  // react, query). O rótulo livre de quem chamou vai junto no próprio erro, para
  // não perder o "de onde veio" que o console daria.
  const rotulado =
    erro instanceof Error
      ? Object.assign(erro, { origemDetalhada: origem })
      : erro;
  reportarErro("error", rotulado);
}
