import { describe, expect, it } from "vitest";
import {
  dominioDaEmpresa,
  inteiroOuVazio,
  semIndefinidos,
  textoOuVazio,
} from "../crm-empresa.ts";

it("dominio: tira protocolo, www e caminho", () => {
  expect("acme.com.br").toEqual(dominioDaEmpresa({ website: "https://www.Acme.com.br/sobre" }));
});

it("dominio: aceita site sem protocolo", () => {
  expect("acme.com.br").toEqual(dominioDaEmpresa({ website: "acme.com.br" }));
});

it("dominio: sem site ou sem ponto devolve null", () => {
  expect(null).toEqual(dominioDaEmpresa({ website: null }));
  expect(null).toEqual(dominioDaEmpresa({ website: "   " }));
  expect(null).toEqual(dominioDaEmpresa({ website: "localhost" }));
});

it(
  "texto vazio vira undefined para nao sobrescrever campo no CRM",
  () => {
    expect(undefined).toEqual(textoOuVazio("  "));
    expect(undefined).toEqual(textoOuVazio(null));
    expect("Varejo").toEqual(textoOuVazio("  Varejo "));
  },
);

it("inteiro arredonda e descarta lixo", () => {
  expect(121).toEqual(inteiroOuVazio("120.6"));
  expect(0).toEqual(inteiroOuVazio(0));
  expect(undefined).toEqual(inteiroOuVazio("muitos"));
  expect(undefined).toEqual(inteiroOuVazio(null));
});

it("semIndefinidos remove so as chaves indefinidas", () => {
  expect({ a: 1, c: false, d: "" }).toEqual(semIndefinidos({ a: 1, b: undefined, c: false, d: "" } as Record<
      string,
      unknown
    >));
});
