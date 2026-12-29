// Ponte das asserções do Deno para o vitest (A-133).
//
// 11 arquivos de teste das edge functions foram escritos para `deno test`:
// usam `Deno.test` e importam `assert*` de `https://deno.land/std@.../assert/mod.ts`.
// O vitest/Node nao resolve URL, entao eles ficavam EXCLUIDOS do `npm run test`
// e so rodavam na rotina diaria -- que vinha sendo cancelada. Regressao nesses
// modulos (upsert de empresas, normalizacao do Instagram, SCIM, preferencia de
// notificacao...) so aparecia no dia seguinte, ou nunca.
//
// Em vez de reescrever 93 testes, o `vitest.config.ts` aponta aquela URL para
// este arquivo e o setup define `Deno.test`. Os testes nao mudaram uma linha.
import { expect } from "vitest";

export function assert(condicao: unknown, mensagem?: string): asserts condicao {
  expect(condicao, mensagem).toBeTruthy();
}

export function assertEquals<T>(atual: T, esperado: T, mensagem?: string): void {
  expect(atual, mensagem).toEqual(esperado);
}

export function assertNotEquals<T>(atual: T, esperado: T, mensagem?: string): void {
  expect(atual, mensagem).not.toEqual(esperado);
}

export function assertStrictEquals<T>(atual: T, esperado: T, mensagem?: string): void {
  expect(atual, mensagem).toBe(esperado);
}

export function assertExists<T>(valor: T, mensagem?: string): void {
  expect(valor ?? null, mensagem).not.toBeNull();
}

export function assertStringIncludes(atual: string, trecho: string, mensagem?: string): void {
  expect(atual, mensagem).toContain(trecho);
}

export function assertMatch(atual: string, padrao: RegExp, mensagem?: string): void {
  expect(atual, mensagem).toMatch(padrao);
}

export function assertThrows(fn: () => unknown, _erro?: unknown, mensagem?: string): void {
  expect(fn, mensagem).toThrow();
}

export async function assertRejects(fn: () => Promise<unknown>, mensagem?: string): Promise<void> {
  await expect(fn(), mensagem).rejects.toThrow();
}

export function fail(mensagem = "falhou"): never {
  throw new Error(mensagem);
}
