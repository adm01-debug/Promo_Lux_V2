import { describe, it, expect } from "vitest";
import type { Page } from "@playwright/test";
import { exigirForaDoLogin } from "@/../e2e/helpers/auth";

/**
 * Achado do Design (recado 9339 do mural): a sessao falsa ficava gravada com a
 * chave errada, as telas com login caiam em `/auth` e o teste passava porque o
 * unico sinal era `text=Dashboard` — que a propria tela de login mostra.
 *
 * Aqui a guarda e exercida sozinha: so a URL importa. Se alguem tirar a
 * chamada de `enterDemoMode`/`loginOrDemo`, estes testes continuam verdes e o
 * `guardiao-login-nao-chamado.test` abaixo cobre isso.
 */
const paginas = (...urls: string[]) => urls;

function paginaEm(url: string): Page {
  return { url: () => url } as unknown as Page;
}

describe("exigirForaDoLogin", () => {
  it.each(paginas(
    "https://app.exemplo.com/login",
    "https://app.exemplo.com/auth",
    "https://app.exemplo.com/auth/callback",
    "https://app.exemplo.com/cadastro",
    "https://app.exemplo.com/signup",
    "https://app.exemplo.com/login/",
    "https://app.exemplo.com/dashboard?redirect=%2Fconfiguracoes",
    "https://app.exemplo.com/?view=lusha",
  ))("recusa %s", async (url) => {
    await expect(exigirForaDoLogin(paginaEm(url))).rejects.toThrow(/sessao nao foi aceita/);
  });

  it.each(paginas(
    "https://app.exemplo.com/",
    "https://app.exemplo.com/dashboard",
    "https://app.exemplo.com/settings/organizacao",
    "https://app.exemplo.com/authores",
  ))("aceita %s", async (url) => {
    await expect(exigirForaDoLogin(paginaEm(url))).resolves.toBeUndefined();
  });
});
